from app.ai.base import AIProvider
from app.config import get_settings

settings = get_settings()

_providers: dict[str, AIProvider] = {}


def get_ai_provider(provider_name: str | None = None) -> AIProvider:
    provider_name = provider_name or settings.DEFAULT_AI_PROVIDER

    if provider_name == "openai" and not settings.OPENAI_API_KEY:
        provider_name = "mock"

    if provider_name not in _providers:
        if provider_name == "openai":
            from app.ai.openai_provider import OpenAIProvider

            _providers[provider_name] = OpenAIProvider()
        elif provider_name == "ollama":
            from app.ai.ollama_provider import OllamaProvider

            _providers[provider_name] = OllamaProvider()
        elif provider_name == "mock":
            from app.ai.mock_provider import MockProvider

            _providers[provider_name] = MockProvider()
        else:
            raise ValueError(f"Unknown AI provider: {provider_name}")
    return _providers[provider_name]
