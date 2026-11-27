from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

_BACKEND_DIR = Path(__file__).resolve().parent.parent.parent


class Settings(BaseSettings):
    """Konfiguracja bramki FastAPI AuraVision."""

    PROJECT_NAME: str = "AuraVision AI Gateway"
    API_V1_PREFIX: str = "/v1"
    DEBUG: bool = True

    # Timeout fail-safe
    LATENCY_TIMEOUT_MS: int = 4000

    # Tryb deweloperski (Mock Provider) - zoptymalizowana inferencja vLLM PagedAttention
    MOCK_AI_RESPONSE: bool = True
    MOCK_LATENCY_MS: int = 250

    # Konfiguracja silnika vLLM
    VLLM_API_BASE_URL: str = "http://auravision-vllm:8000/v1"
    VLLM_MODEL_NAME: str = "Qwen/Qwen2.5-VL-3B-Instruct"
    VLLM_TIMEOUT_SECONDS: float = 3.5
    VLLM_MAX_TOKENS: int = 60
    VLLM_TEXT_MAX_TOKENS: int = 180
    VLLM_TEMPERATURE: float = 0.0
    VLLM_TOP_P: float = 0.9
    VLLM_STOP_SEQUENCES: list[str] = ["\n\n"]

    # Budżet opóźnień potoku inferencji E2E
    LATENCY_BUDGET_MAX_E2E_MS: int = 2000
    LATENCY_BUDGET_TARGET_MS: int = 1540

    # CORS
    ALLOWED_ORIGINS: list[str] = ["*"]

    # Zabezpieczenia sieciowe i Rate Limiting
    RATE_LIMIT_ENABLED: bool = True
    RATE_LIMIT_PER_MINUTE: int = 15
    SECURITY_HEADERS_ENABLED: bool = True
    ENABLE_HSTS: bool = False
    API_KEY: str | None = None
    API_KEY_HEADER_NAME: str = "X-API-Key"

    model_config = SettingsConfigDict(
        env_file=str(_BACKEND_DIR / ".env") if (_BACKEND_DIR / ".env").exists() else ".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )


settings = Settings()
