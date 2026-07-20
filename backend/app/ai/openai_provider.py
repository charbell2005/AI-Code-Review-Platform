import json

from openai import AsyncOpenAI

from app.ai.base import AIProvider
from app.config import get_settings

settings = get_settings()


class OpenAIProvider(AIProvider):
    def __init__(self):
        self.client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)

    async def complete(self, prompt: str, system_prompt: str = "", model: str = "", custom_rules: list[dict] | None = None) -> dict:
        model = model or settings.OPENAI_MODEL
        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        response = await self.client.chat.completions.create(
            model=model,
            messages=messages,
            temperature=0.3,
            max_tokens=8192,
            response_format={"type": "json_object"},
        )

        content = response.choices[0].message.content or "{}"
        tokens_used = response.usage.total_tokens if response.usage else 0

        try:
            parsed = json.loads(content)
        except json.JSONDecodeError:
            parsed = {"raw": content}

        parsed["tokens_used"] = tokens_used
        return parsed
