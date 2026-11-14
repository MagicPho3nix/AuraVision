"""Ochrona zasobów GPU przed przeciążeniem i atakami DoS (Rate Limiting)."""

import time
from collections import defaultdict
from typing import Callable
from fastapi import Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from app.core.config import settings
from app.core.errors import TTS_FEEDBACK_MESSAGES

EXCLUDED_PATHS = {"/health", "/docs", "/openapi.json", "/redoc"}


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Ogranicza częstotliwość żądań per IP, chroniąc GPU przed przeciążeniem."""

    def __init__(self, app, max_requests: int | None = None, window_seconds: int = 60) -> None:
        super().__init__(app)
        self.custom_max_requests = max_requests
        self.window_seconds = window_seconds
        self.requests: dict[str, list[float]] = defaultdict(list)

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        if not settings.RATE_LIMIT_ENABLED or request.url.path in EXCLUDED_PATHS:
            return await call_next(request)

        max_req = self.custom_max_requests if self.custom_max_requests is not None else settings.RATE_LIMIT_PER_MINUTE
        client_ip = request.headers.get("X-Forwarded-For", "").split(",")[0].strip()
        if not client_ip:
            client_ip = request.client.host if request.client else "unknown"

        now = time.time()
        window_start = now - self.window_seconds
        timestamps = [t for t in self.requests[client_ip] if t > window_start]

        if len(timestamps) >= max_req:
            retry_after = max(1, int(self.window_seconds - (now - timestamps[0])))
            payload = {
                "type": "https://auravision.app/errors/rate-limit-exceeded",
                "title": "Rate Limit Exceeded",
                "status": 429,
                "detail": f"Przekroczono limit {max_req} żądań na minutę. Zwolnij tempo.",
                "instance": request.url.path,
                "error_code": "SERVER_OVERLOAD",
                "tts_feedback_pl": TTS_FEEDBACK_MESSAGES["RATE_LIMIT_EXCEEDED"],
            }
            return JSONResponse(
                status_code=429,
                content=payload,
                media_type="application/problem+json",
                headers={"Retry-After": str(retry_after)},
            )

        timestamps.append(now)
        self.requests[client_ip] = timestamps

        response: Response = await call_next(request)
        response.headers["X-RateLimit-Limit"] = str(max_req)
        response.headers["X-RateLimit-Remaining"] = str(max(0, max_req - len(timestamps)))
        return response
