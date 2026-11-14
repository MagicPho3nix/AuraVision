from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Konfiguracja bramki FastAPI AuraVision zgodna z Pydantic Settings."""

    PROJECT_NAME: str = "AuraVision AI Gateway"
    API_V1_PREFIX: str = "/v1"
    DEBUG: bool = True

    # Timeout fail-safe (REQ-FEAT-007)
    LATENCY_TIMEOUT_MS: int = 4000

    # Tryb deweloperski (Mock Provider domyślnie aktywny w środowisku deweloperskim)
    MOCK_AI_RESPONSE: bool = True
    MOCK_LATENCY_MS: int = 800

    # Adres i model silnika vLLM z PagedAttention (lokalny lub chmurowy)
    VLLM_API_BASE_URL: str = "http://auravision-vllm:8000/v1"
    VLLM_MODEL_NAME: str = "Qwen/Qwen2.5-VL-3B-Instruct"
    VLLM_TIMEOUT_SECONDS: float = 3.5
    VLLM_MAX_TOKENS: int = 40
    VLLM_TEMPERATURE: float = 0.2

    # CORS
    ALLOWED_ORIGINS: list[str] = ["*"]

    # Bezpieczeństwo i Rate Limiting 
    RATE_LIMIT_ENABLED: bool = True
    RATE_LIMIT_PER_MINUTE: int = 15
    SECURITY_HEADERS_ENABLED: bool = True
    ENABLE_HSTS: bool = False
    API_KEY: str | None = None
    API_KEY_HEADER_NAME: str = "X-API-Key"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )


settings = Settings()

