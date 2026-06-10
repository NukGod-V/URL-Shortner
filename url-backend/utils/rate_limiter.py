# utils/rate_limiter.py
import os
import time
from fastapi import HTTPException, Request, status
import redis

REDIS_HOST = os.getenv("REDIS_HOST", "localhost")
redis_client = redis.Redis(host=REDIS_HOST, port=6379, db=0, decode_responses=True)

class RateLimiter:
    def __init__(self, limit: int = 5, window_seconds: int = 60):
        # Configuration is securely stored inside the class instance
        self.limit = limit
        self.window_seconds = window_seconds

    # The __call__ method is what FastAPI will execute on every HTTP request
    async def __call__(self, request: Request):
        client_ip = request.client.host
        redis_key = f"rate_limit:{client_ip}"

        current_time_ms = int(time.time() * 1000)
        window_ms = self.window_seconds * 1000
        clear_before_time = current_time_ms - window_ms

        pipe = redis_client.pipeline()
        pipe.zremrangebyscore(redis_key, 0, clear_before_time)
        pipe.zcard(redis_key)

        _, current_request_count = pipe.execute()

        if current_request_count >= self.limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail={
                    "error": "Too Many Requests",
                    "message": f"Rate limit exceeded. Maximum {self.limit} requests per {self.window_seconds}s.",
                }
            )

        pipe.zadd(redis_key, {str(current_time_ms): current_time_ms})
        pipe.expire(redis_key, self.window_seconds * 2)
        pipe.execute()

        return True