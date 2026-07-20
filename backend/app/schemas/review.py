import json
import re
from datetime import datetime
from typing import Any

from pydantic import BaseModel, field_validator, field_serializer


VALID_LANGUAGES = {"Python", "Java", "JavaScript", "TypeScript", "C++", "C#", "Go", "Rust", "PHP"}
VALID_MODELS = {"gpt-4o", "gpt-4o-mini", "mock", "codellama", "deepseek-coder"}
VALID_PROVIDERS = {"openai", "ollama", "mock"}


class ReviewCreate(BaseModel):
    title: str | None = None
    code: str
    language: str
    ai_model: str = "mock"
    ai_provider: str = "mock"

    @field_validator("title")
    @classmethod
    def validate_title(cls, v: str | None) -> str | None:
        if v is not None:
            v = v.strip()
            if len(v) > 255:
                raise ValueError("Title must be 255 characters or less")
            if not v:
                return None
        return v

    @field_validator("code")
    @classmethod
    def validate_code(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Code cannot be empty")
        if len(v) > 500_000:
            raise ValueError("Code exceeds maximum length of 500KB")
        return v

    @field_validator("language")
    @classmethod
    def validate_language(cls, v: str) -> str:
        if v not in VALID_LANGUAGES:
            raise ValueError(f"Unsupported language. Supported: {', '.join(sorted(VALID_LANGUAGES))}")
        return v

    @field_validator("ai_model")
    @classmethod
    def validate_model(cls, v: str) -> str:
        if v not in VALID_MODELS:
            raise ValueError(f"Unknown model. Available: {', '.join(sorted(VALID_MODELS))}")
        return v

    @field_validator("ai_provider")
    @classmethod
    def validate_provider(cls, v: str) -> str:
        if v not in VALID_PROVIDERS:
            raise ValueError(f"Unknown provider. Available: {', '.join(sorted(VALID_PROVIDERS))}")
        return v


class ReviewResponse(BaseModel):
    id: str
    title: str | None
    code: str
    language: str
    ai_model: str
    ai_provider: str
    status: str
    created_at: datetime
    result: "ReviewResultResponse | None" = None

    model_config = {"from_attributes": True}


class ReviewResultResponse(BaseModel):
    id: str
    overall_score: int
    summary: str
    bugs: Any
    security_issues: Any
    performance: Any
    complexity: Any
    code_smells: Any
    best_practices: Any
    refactoring_suggestions: Any
    documentation: Any
    suggestions: Any = []
    tokens_used: int
    processing_time_ms: int
    created_at: datetime

    model_config = {"from_attributes": True}

    @field_validator("bugs", "security_issues", "performance", "code_smells", "best_practices", "refactoring_suggestions", mode="before")
    @classmethod
    def parse_json_list(cls, v: Any) -> Any:
        if isinstance(v, str):
            try:
                return json.loads(v)
            except (json.JSONDecodeError, TypeError):
                return []
        return v or []

    @field_validator("complexity", "documentation", mode="before")
    @classmethod
    def parse_json_dict(cls, v: Any) -> Any:
        if isinstance(v, str):
            try:
                return json.loads(v)
            except (json.JSONDecodeError, TypeError):
                return {}
        return v or {}

    @field_validator("suggestions", mode="before")
    @classmethod
    def parse_json_suggestions(cls, v: Any) -> Any:
        if isinstance(v, str):
            try:
                return json.loads(v)
            except (json.JSONDecodeError, TypeError):
                return []
        return v or []


class ReviewComparison(BaseModel):
    reviews: list[ReviewResponse]
    diffs: list[dict]


class ReviewListResponse(BaseModel):
    reviews: list[ReviewResponse]
    total: int
    page: int
    per_page: int


class CodeExplainRequest(BaseModel):
    code: str
    language: str
    ai_model: str = "mock"
    ai_provider: str = "mock"

    @field_validator("code")
    @classmethod
    def validate_code(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Code cannot be empty")
        if len(v) > 100_000:
            raise ValueError("Code exceeds maximum length of 100KB for explanation")
        return v

    @field_validator("language")
    @classmethod
    def validate_language(cls, v: str) -> str:
        if v not in VALID_LANGUAGES:
            raise ValueError(f"Unsupported language. Supported: {', '.join(sorted(VALID_LANGUAGES))}")
        return v


class CodeExplainResponse(BaseModel):
    explanation: str
    inputs: str
    outputs: str
    complexity: str
    edge_cases: list[str]
