from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_admin_user
from app.database import get_db
from app.models.api_usage import APIUsage
from app.models.review import Review
from app.models.user import User
from app.schemas.admin import AdminStats

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/stats", response_model=AdminStats)
async def get_stats(
    user: User = Depends(get_admin_user),
    db: AsyncSession = Depends(get_db),
):
    total_users = (await db.execute(select(func.count(User.id)))).scalar() or 0
    total_reviews = (await db.execute(select(func.count(Review.id)))).scalar() or 0

    usage_result = await db.execute(
        select(
            func.coalesce(func.sum(APIUsage.tokens_input + APIUsage.tokens_output), 0),
            func.coalesce(func.sum(APIUsage.cost), 0.0),
        )
    )
    row = usage_result.one()
    total_tokens = row[0]
    total_cost = float(row[1])

    lang_result = await db.execute(
        select(Review.language, func.count(Review.id).label("count"))
        .group_by(Review.language)
        .order_by(func.count(Review.id).desc())
        .limit(10)
    )
    most_used_languages = [{"language": r[0], "count": r[1]} for r in lang_result.all()]

    active_users = (await db.execute(select(func.count(User.id)).where(User.is_active == True))).scalar() or 0

    from datetime import datetime, timedelta, timezone

    week_ago = datetime.now(timezone.utc) - timedelta(days=7)
    recent = (await db.execute(select(func.count(Review.id)).where(Review.created_at >= week_ago))).scalar() or 0

    return AdminStats(
        total_users=total_users,
        total_reviews=total_reviews,
        total_ai_usage_tokens=total_tokens,
        total_api_cost=total_cost,
        most_used_languages=most_used_languages,
        recent_reviews_count=recent,
        active_users_count=active_users,
    )
