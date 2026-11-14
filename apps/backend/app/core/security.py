"""Moduł bezpieczeństwa transportu, nagłówków HTTP i autoryzacji."""

from typing import Callable
from fastapi import Request, Response, status
from starlette.middleware.base import BaseHTTPMiddleware
from app.core.config import settings
from app.core.errors import ProblemDetailsException, TTS_FEEDBACK_MESSAGES


DOCS_PATHS = {"/docs", "/redoc", "/openapi.json"}


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Wstrzykuje restrykcyjne nagłówki bezpieczeństwa (HSTS, CSP, no-sniff, frame-deny)."""

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        response: Response = await call_next(request)

        if settings.SECURITY_HEADERS_ENABLED:
            response.headers["X-Content-Type-Options"] = "nosniff"
            response.headers["X-Frame-Options"] = "DENY"
            response.headers["Referrer-Policy"] = "no-referrer"

            # Dla interaktywnej dokumentacji Swagger UI zezwalamy na assety CDN
            if request.url.path in DOCS_PATHS:
                response.headers["Content-Security-Policy"] = (
                    "default-src 'self'; "
                    "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
                    "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
                    "img-src 'self' data: https://fastapi.tiangolo.com; "
                    "frame-ancestors 'none'"
                )
            else:
                response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"

            if settings.ENABLE_HSTS:
                response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"

        return response


async def verify_api_key(request: Request) -> None:
    """Weryfikuje klucz API, jeśli został zdefiniowany w konfiguracji."""
    if not settings.API_KEY:
        return

    client_key = request.headers.get(settings.API_KEY_HEADER_NAME)
    if client_key != settings.API_KEY:
        raise ProblemDetailsException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            error_code="UNAUTHORIZED",
            title="Unauthorized API Access",
            detail="Brak lub nieprawidłowy klucz API w nagłówku żądania.",
            tts_feedback_pl=TTS_FEEDBACK_MESSAGES["UNAUTHORIZED"],
            type_uri="https://auravision.app/errors/unauthorized",
        )
