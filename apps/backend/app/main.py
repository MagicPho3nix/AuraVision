import sys
from pathlib import Path

# Zapewnienie dostępności katalogu apps/backend w sys.path
backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1 import api_v1_router
from app.core.config import settings
from app.core.errors import (
    ProblemDetailsException,
    problem_details_exception_handler,
    validation_exception_handler,
)
from app.core.security import SecurityHeadersMiddleware
from app.middlewares import RateLimitMiddleware, TelemetryMiddleware

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Asynchroniczna bramka inferencji AI dla osób niewidomych i słabowidzących",
    version="1.0.0",
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
)

# Rejestracja middleware w kolejności przetwarzania żądań
app.add_middleware(TelemetryMiddleware)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RateLimitMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Rejestracja obsługi błędów RFC 7807 ze zwracanym polem tts_feedback_pl
app.add_exception_handler(ProblemDetailsException, problem_details_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)

# Rejestracja endpointów API v1
app.include_router(api_v1_router, prefix=settings.API_V1_PREFIX)


@app.get("/health", tags=["system"], summary="Status działania serwera")
async def health_check() -> dict[str, str | bool]:
    """Zwraca stan zdrowia bramki FastAPI oraz tryb pracy."""
    return {
        "status": "ok",
        "mock_mode": settings.MOCK_AI_RESPONSE,
        "vllm_model": settings.VLLM_MODEL_NAME,
    }

