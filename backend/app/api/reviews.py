import json
import time

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import JSONResponse
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user
from app.database import get_db
from app.models.review import Review, ReviewResult
from app.models.rule import ReviewRule
from app.models.user import User
from app.schemas.review import (
    CodeExplainRequest,
    CodeExplainResponse,
    ReviewComparison,
    ReviewCreate,
    ReviewListResponse,
    ReviewResponse,
)
from app.services.ai_service import AIService

router = APIRouter(prefix="/reviews", tags=["Reviews"])


@router.post("/", response_model=ReviewResponse, status_code=status.HTTP_201_CREATED)
async def create_review(
    data: ReviewCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    review = Review(
        user_id=user.id,
        title=data.title,
        code=data.code,
        language=data.language,
        ai_model=data.ai_model,
        ai_provider=data.ai_provider,
        status="processing",
    )
    db.add(review)
    await db.flush()

    # Fetch active custom rules
    rules_result = await db.execute(
        select(ReviewRule).where(ReviewRule.user_id == user.id, ReviewRule.is_active == True)
    )
    active_rules = [{"title": r.title, "description": r.description, "severity": r.severity} for r in rules_result.scalars().all()]

    ai_service = AIService()
    start = time.time()
    try:
        result_data = await ai_service.review_code(
            code=data.code,
            language=data.language,
            model=data.ai_model,
            provider=data.ai_provider,
            custom_rules=active_rules or None,
        )
        processing_time = int((time.time() - start) * 1000)

        review_result = ReviewResult(
            review_id=review.id,
            overall_score=result_data.get("overall_score", 0),
            summary=result_data.get("summary", ""),
            bugs=json.dumps(result_data.get("bugs", [])),
            security_issues=json.dumps(result_data.get("security_issues", [])),
            performance=json.dumps(result_data.get("performance", [])),
            complexity=json.dumps(result_data.get("complexity", {})),
            code_smells=json.dumps(result_data.get("code_smells", [])),
            best_practices=json.dumps(result_data.get("best_practices", [])),
            refactoring_suggestions=json.dumps(result_data.get("refactoring_suggestions", [])),
            documentation=json.dumps(result_data.get("documentation", {})),
            suggestions=json.dumps(result_data.get("suggestions", [])),
            tokens_used=result_data.get("tokens_used", 0),
            processing_time_ms=processing_time,
        )
        db.add(review_result)
        review.status = "completed"
    except Exception as e:
        review.status = "failed"
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"AI review failed: {str(e)}")

    await db.flush()
    result = await db.execute(
        select(Review).where(Review.id == review.id).options(selectinload(Review.result))
    )
    return result.scalar_one()


@router.get("/", response_model=ReviewListResponse)
async def list_reviews(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    language: str | None = None,
    search: str | None = None,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    query = select(Review).where(Review.user_id == user.id).options(selectinload(Review.result))
    count_query = select(func.count(Review.id)).where(Review.user_id == user.id)

    if language:
        query = query.where(Review.language == language)
        count_query = count_query.where(Review.language == language)
    if search:
        query = query.where(Review.title.ilike(f"%{search}%"))
        count_query = count_query.where(Review.title.ilike(f"%{search}%"))

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    query = query.order_by(Review.created_at.desc()).offset((page - 1) * per_page).limit(per_page)
    result = await db.execute(query)
    reviews = result.scalars().all()

    return ReviewListResponse(reviews=reviews, total=total, page=page, per_page=per_page)


@router.get("/compare", response_model=ReviewComparison)
async def compare_reviews(
    ids: str = Query(..., description="Comma-separated review IDs (2-5)"),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    id_list = [i.strip() for i in ids.split(",") if i.strip()]
    if len(id_list) < 2 or len(id_list) > 5:
        raise HTTPException(status_code=400, detail="Provide 2-5 review IDs")
    result = await db.execute(
        select(Review).where(Review.id.in_(id_list), Review.user_id == user.id).options(selectinload(Review.result))
    )
    reviews = result.scalars().all()
    if len(reviews) != len(id_list):
        raise HTTPException(status_code=404, detail="Some reviews not found")
    reviewed_ids = {r.id for r in reviews}
    ordered = [r for r in reviews if r.id in reviewed_ids]
    diffs = []
    for i in range(len(ordered)):
        for j in range(i + 1, len(ordered)):
            a, b = ordered[i], ordered[j]
            a_score = a.result.overall_score if a.result else 0
            b_score = b.result.overall_score if b.result else 0
            diffs.append({
                "review_a": {"id": a.id, "title": a.title, "language": a.language, "score": a_score},
                "review_b": {"id": b.id, "title": b.title, "language": b.language, "score": b_score},
                "score_delta": b_score - a_score,
                "findings_delta": {
                    "bugs": (len(json.loads(b.result.bugs)) if b.result and b.result.bugs else 0)
                          - (len(json.loads(a.result.bugs)) if a.result and a.result.bugs else 0),
                    "security": (len(json.loads(b.result.security_issues)) if b.result and b.result.security_issues else 0)
                              - (len(json.loads(a.result.security_issues)) if a.result and a.result.security_issues else 0),
                    "performance": (len(json.loads(b.result.performance)) if b.result and b.result.performance else 0)
                                 - (len(json.loads(a.result.performance)) if a.result and a.result.performance else 0),
                },
            })
    return ReviewComparison(reviews=ordered, diffs=diffs)


@router.get("/{review_id}", response_model=ReviewResponse)
async def get_review(
    review_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Review).where(Review.id == review_id, Review.user_id == user.id).options(selectinload(Review.result))
    )
    review = result.scalar_one_or_none()
    if not review:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found")
    return review


@router.delete("/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_review(
    review_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Review).where(Review.id == review_id, Review.user_id == user.id))
    review = result.scalar_one_or_none()
    if not review:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found")
    await db.delete(review)


@router.post("/explain", response_model=CodeExplainResponse)
async def explain_code(
    data: CodeExplainRequest,
    user: User = Depends(get_current_user),
):
    ai_service = AIService()
    result = await ai_service.explain_code(
        code=data.code,
        language=data.language,
        model=data.ai_model,
        provider=data.ai_provider,
    )
    return result


@router.get("/{review_id}/export/{format_type}")
async def export_review(
    review_id: str,
    format_type: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if format_type not in ("json", "markdown", "pdf"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid format")

    result = await db.execute(
        select(Review).where(Review.id == review_id, Review.user_id == user.id).options(selectinload(Review.result))
    )
    review = result.scalar_one_or_none()
    if not review:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found")

    if format_type == "json":
        r = review.result
        if not r:
            return {}
        return JSONResponse(content={
            "overall_score": r.overall_score,
            "summary": r.summary,
            "bugs": json.loads(r.bugs) if r.bugs else [],
            "security_issues": json.loads(r.security_issues) if r.security_issues else [],
            "performance": json.loads(r.performance) if r.performance else [],
            "complexity": json.loads(r.complexity) if r.complexity else {},
            "code_smells": json.loads(r.code_smells) if r.code_smells else [],
            "best_practices": json.loads(r.best_practices) if r.best_practices else [],
            "refactoring_suggestions": json.loads(r.refactoring_suggestions) if r.refactoring_suggestions else [],
            "documentation": json.loads(r.documentation) if r.documentation else {},
        })

    if format_type == "markdown":
        r = review.result
        if not r:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No result yet")
        bugs = json.loads(r.bugs) if r.bugs else []
        security = json.loads(r.security_issues) if r.security_issues else []
        perf = json.loads(r.performance) if r.performance else []
        smells = json.loads(r.code_smells) if r.code_smells else []
        practices = json.loads(r.best_practices) if r.best_practices else []
        refs = json.loads(r.refactoring_suggestions) if r.refactoring_suggestions else []

        md = f"# Code Review: {review.title or 'Untitled'}\n\n"
        md += f"**Language:** {review.language}\n**Score:** {r.overall_score}/100\n\n"
        md += f"## Summary\n{r.summary}\n\n"
        md += "## Bugs\n"
        for bug in bugs:
            md += f"- **{bug.get('severity', 'N/A')}**: {bug.get('explanation', '')}\n  Fix: {bug.get('suggested_fix', '')}\n\n"
        md += "## Security Issues\n"
        for issue in security:
            md += f"- **{issue.get('type', 'N/A')}**: {issue.get('description', '')}\n\n"
        md += "## Performance\n"
        for p in perf:
            md += f"- {p.get('issue', '')}\n  Suggestion: {p.get('suggestion', '')}\n\n"
        md += "## Code Smells\n"
        for s in smells:
            md += f"- {s.get('type', '')}: {s.get('description', '')}\n\n"
        md += "## Best Practices\n"
        for bp in practices:
            md += f"- {bp.get('principle', '')}: {bp.get('suggestion', '')}\n\n"
        md += "## Refactoring Suggestions\n"
        for ref in refs:
            md += f"### {ref.get('title', '')}\n{ref.get('explanation', '')}\n```{review.language}\n{ref.get('code', '')}\n```\n\n"

        return JSONResponse(content={"markdown": md})

    if format_type == "pdf":
        r = review.result
        if not r:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No result yet")
        from app.services.pdf_service import generate_review_pdf
        pdf_bytes = generate_review_pdf(review, r)
        from fastapi.responses import Response
        return Response(content=pdf_bytes, media_type="application/pdf",
                       headers={"Content-Disposition": f'attachment; filename="review-{review_id}.pdf"'})

