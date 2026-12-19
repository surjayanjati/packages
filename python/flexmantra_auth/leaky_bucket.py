import time
from typing import Callable, Optional
from fastapi import HTTPException, Request, status

from .redis_manager import RedisManager


class LeakyBucketLimiter:
    def __init__(
        self,
        redis_manager: RedisManager,
        capacity: int = 10,
        leak_rate_per_sec: float = 1.0,
        key_prefix: str = "leaky_bucket",
        key_func: Optional[Callable[[Request], str]] = None,
    ) -> None:
        self.redis = redis_manager
        self.capacity = capacity
        self.leak_rate_per_sec = leak_rate_per_sec
        self.key_prefix = key_prefix
        self.key_func = key_func or self._default_key

    def _default_key(self, request: Request) -> str:
        client_ip = request.client.host if request.client else "unknown"
        return f"{self.key_prefix}:{client_ip}:{request.url.path}"

    async def __call__(self, request: Request) -> None:
        key = self.key_func(request)
        now = time.time()

        raw = await self.redis.get(key)
        if raw:
            water_str, last_str = raw.split(":", 1)
            water = float(water_str)
            last_time = float(last_str)
        else:
            water = 0.0
            last_time = now

        elapsed = max(0.0, now - last_time)
        water = max(0.0, water - elapsed * self.leak_rate_per_sec)

        if water + 1.0 > self.capacity:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded (leaky bucket full)",
            )

        water += 1.0
        ttl = max(1, int(self.capacity / self.leak_rate_per_sec) + 1)
        await self.redis.set(key, f"{water}:{now}", ex=ttl)
