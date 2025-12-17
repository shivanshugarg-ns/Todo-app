import time
from typing import Dict, Tuple

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse


def add_rate_limit_middleware(app: FastAPI, *, max_requests: int = 120, window_seconds: int = 60) -> None:
    buckets: Dict[str, Tuple[float, int]] = {}

    @app.middleware("http")
    async def rate_limit(request: Request, call_next):
        client_ip = request.client.host if request.client else "unknown"
        now = time.time()

        window_start, count = buckets.get(client_ip, (now, 0))
        if now - window_start >= window_seconds:
            window_start, count = now, 0

        if count >= max_requests:
            retry_after = max(1, int(window_seconds - (now - window_start)))
            return JSONResponse(
                status_code=429,
                content={"detail": "Rate limit exceeded"},
                headers={"Retry-After": str(retry_after)},
            )

        buckets[client_ip] = (window_start, count + 1)
        return await call_next(request)
