import json

import httpx

from app.ai.base import AIProvider
from app.config import get_settings

settings = get_settings()


class OllamaProvider(AIProvider):
    def __init__(self):
        self.base_url = settings.OLLAMA_BASE_URL

    async def complete(self, prompt: str, system_prompt: str = "", model: str = "", custom_rules: list[dict] | None = None) -> dict:
        model = model or settings.OLLAMA_MODEL
        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(
                f"{self.base_url}/api/chat",
                json={
                    "model": model,
                    "messages": messages,
                    "stream": False,
                    "format": "json",
                },
            )
            response.raise_for_status()
            data = response.json()

        content = data.get("message", {}).get("content", "{}")
        tokens_used = data.get("eval_count", 0) + data.get("prompt_eval_count", 0)

        try:
            parsed = json.loads(content)
        except json.JSONDecodeError:
            parsed = {"raw": content}

        parsed["tokens_used"] = tokens_used
        return parsed
