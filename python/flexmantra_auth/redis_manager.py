from typing import Any, Optional
import redis.asyncio as aioredis


class RedisManager:
    def __init__(self, redis_url: str) -> None:
        if not redis_url:
            raise ValueError("redis_url is required")
        self.client = aioredis.from_url(redis_url, decode_responses=True)

    async def get(self, key: str) -> Optional[str]:
        return await self.client.get(key)

    async def set(
        self, key: str, value: Any, ex: Optional[int] = None
    ) -> bool:
        return bool(await self.client.set(key, value, ex=ex))

    async def delete(self, key: str) -> int:
        return int(await self.client.delete(key))

    async def incr(self, key: str) -> int:
        return int(await self.client.incr(key))

    async def expire(self, key: str, seconds: int) -> bool:
        return bool(await self.client.expire(key, seconds))
