import os
from typing import Dict, List, Set, Tuple

try:
    import redis.asyncio as aioredis
except ImportError:  # pragma: no cover
    aioredis = None


class FeedCache:
    """
    Redis-backed session & feed cache:
      - seen:{user_id} -> Redis Set of seen clip IDs
      - feed:{user_id} -> Redis Sorted Set of (clip_id, score)
    Falls back cleanly to in-memory structures when Redis is not running.
    """

    def __init__(self) -> None:
        self.redis_url = os.getenv("REDIS_URL", "")
        self._client = None
        self._mem_seen: Dict[str, Set[str]] = {}
        self._mem_feed: Dict[str, Dict[str, float]] = {}

    async def connect(self) -> bool:
        if not self.redis_url or aioredis is None:
            return False
        try:
            self._client = aioredis.from_url(self.redis_url, decode_responses=True)
            await self._client.ping()
            return True
        except Exception:
            self._client = None
            return False

    @property
    def backend_name(self) -> str:
        return "redis" if self._client is not None else "in-memory"

    async def mark_seen(self, user_id: str, clip_id: str) -> None:
        if self._client is not None:
            await self._client.sadd(f"seen:{user_id}", clip_id)
            return
        self._mem_seen.setdefault(user_id, set()).add(clip_id)

    async def get_seen(self, user_id: str) -> Set[str]:
        if self._client is not None:
            return set(await self._client.smembers(f"seen:{user_id}"))
        return set(self._mem_seen.get(user_id, set()))

    async def store_ranked_feed(self, user_id: str, scored_items: List[Tuple[str, float]]) -> None:
        if not scored_items:
            return
        if self._client is not None:
            key = f"feed:{user_id}"
            await self._client.delete(key)
            await self._client.zadd(key, {cid: score for cid, score in scored_items})
            await self._client.expire(key, 300)
            return
        self._mem_feed[user_id] = {cid: score for cid, score in scored_items}
