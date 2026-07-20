import json
import time

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.database import get_db
from app.models.review import Review, ReviewResult
from app.models.rule import ReviewRule
from app.models.user import User
from app.schemas.review import ReviewCreate
from app.services.ai_service import AIService

router = APIRouter(prefix="/stream", tags=["Streaming"])


@router.post("/review")
async def stream_review(
    data: ReviewCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    async def event_generator():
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

        yield f"data: {json.dumps({'status': 'started', 'message': 'Starting analysis...', 'review_id': str(review.id)})}\n\n"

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

            yield f"data: {json.dumps({'status': 'scoring', 'message': 'Calculating quality score...'})}\n\n"
            yield f"data: {json.dumps({'status': 'score', 'score': result_data.get('overall_score', 0)})}\n\n"

            bugs = result_data.get("bugs", [])
            yield f"data: {json.dumps({'status': 'bugs', 'count': len(bugs), 'data': bugs})}\n\n"

            security = result_data.get("security_issues", [])
            yield f"data: {json.dumps({'status': 'security', 'count': len(security), 'data': security})}\n\n"

            perf = result_data.get("performance", [])
            yield f"data: {json.dumps({'status': 'performance', 'count': len(perf), 'data': perf})}\n\n"

            smells = result_data.get("code_smells", [])
            yield f"data: {json.dumps({'status': 'smells', 'count': len(smells), 'data': smells})}\n\n"

            yield f"data: {json.dumps({'status': 'complexity', 'data': result_data.get('complexity', {})})}\n\n"
            yield f"data: {json.dumps({'status': 'practices', 'data': result_data.get('best_practices', [])})}\n\n"
            yield f"data: {json.dumps({'status': 'refactoring', 'data': result_data.get('refactoring_suggestions', [])})}\n\n"
            yield f"data: {json.dumps({'status': 'documentation', 'data': result_data.get('documentation', {})})}\n\n"

            suggestions = result_data.get("suggestions", [])
            yield f"data: {json.dumps({'status': 'suggestions', 'data': suggestions})}\n\n"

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
            await db.flush()

            yield f"data: {json.dumps({'status': 'complete', 'review_id': str(review.id), 'processing_time_ms': processing_time, 'tokens_used': result_data.get('tokens_used', 0)})}\n\n"

        except Exception as e:
            review.status = "failed"
            await db.flush()
            yield f"data: {json.dumps({'status': 'error', 'message': str(e)})}\n\n"

        yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
