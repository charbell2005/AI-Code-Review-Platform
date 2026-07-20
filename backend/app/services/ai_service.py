from app.ai.prompts import (
    EXPLAIN_SYSTEM_PROMPT,
    REVIEW_SYSTEM_PROMPT,
    REVIEW_USER_PROMPT_TEMPLATE,
)
from app.ai.provider_factory import get_ai_provider


class AIService:
    async def review_code(self, code: str, language: str, model: str = "", provider: str = "", custom_rules: list[dict] | None = None) -> dict:
        ai = get_ai_provider(provider or None)
        prompt = REVIEW_USER_PROMPT_TEMPLATE.format(language=language, code=code)
        result = await ai.complete(prompt=prompt, system_prompt=REVIEW_SYSTEM_PROMPT, model=model, custom_rules=custom_rules)
        return result

    async def explain_code(self, code: str, language: str, model: str = "", provider: str = "") -> dict:
        ai = get_ai_provider(provider or None)
        prompt = f"Explain the following {language} code:\n\n```{language}\n{code}\n```"
        result = await ai.complete(prompt=prompt, system_prompt=EXPLAIN_SYSTEM_PROMPT, model=model)
        return result
