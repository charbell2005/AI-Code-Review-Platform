from abc import ABC, abstractmethod


class AIProvider(ABC):
    @abstractmethod
    async def complete(self, prompt: str, system_prompt: str = "", model: str = "", custom_rules: list[dict] | None = None) -> dict:
        pass
