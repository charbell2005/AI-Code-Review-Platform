from datetime import datetime

from pydantic import BaseModel, field_validator


class RuleCreate(BaseModel):
    title: str
    description: str
    severity: str = "medium"

    @field_validator("title")
    @classmethod
    def validate_title(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 3:
            raise ValueError("Title must be at least 3 characters")
        if len(v) > 255:
            raise ValueError("Title must be 255 characters or less")
        return v

    @field_validator("description")
    @classmethod
    def validate_description(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 10:
            raise ValueError("Description must be at least 10 characters")
        return v

    @field_validator("severity")
    @classmethod
    def validate_severity(cls, v: str) -> str:
        if v not in ("low", "medium", "high", "critical"):
            raise ValueError("Severity must be low, medium, high, or critical")
        return v


class RuleResponse(BaseModel):
    id: str
    title: str
    description: str
    severity: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}
