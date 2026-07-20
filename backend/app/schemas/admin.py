from pydantic import BaseModel


class AdminStats(BaseModel):
    total_users: int
    total_reviews: int
    total_ai_usage_tokens: int
    total_api_cost: float
    most_used_languages: list[dict]
    recent_reviews_count: int
    active_users_count: int
