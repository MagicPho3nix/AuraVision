"""Middleware telemetrii czasowej i identyfikacji żądań (Server-Timing & X-Request-ID)."""

import time
import uuid
from typing import Callable
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware


class TelemetryMiddleware(BaseHTTPMiddleware):
    """Mierzy całkowity czas przetwarzania zapytania oraz dołącza unikalny identyfikator."""

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        request_id = request.headers.get("X-Request-ID") or f"req_{uuid.uuid4().hex[:12]}"
        request.state.request_id = request_id

        start_time = time.perf_counter()
        response: Response = await call_next(request)
        total_duration_ms = (time.perf_counter() - start_time) * 1000

        timing_entries = [f"total;dur={total_duration_ms:.1f};desc=\"Total ASGI Duration\""]

        # Dołączenie szczegółowych metryk inferencji vLLM jeśli zostały wyliczone
        vllm_ttft = getattr(request.state, "vllm_ttft_ms", None)
        vllm_gen = getattr(request.state, "vllm_generation_ms", None)
        if vllm_ttft is not None:
            timing_entries.append(f"vllm_ttft;dur={vllm_ttft};desc=\"Time To First Token\"")
        if vllm_gen is not None:
            timing_entries.append(f"vllm_gen;dur={vllm_gen};desc=\"vLLM Generation\"")

        response.headers["X-Request-ID"] = request_id
        response.headers["Server-Timing"] = ", ".join(timing_entries)

        return response
