import asyncio
from typing import Any, Optional
from pinecone import Pinecone


class PineconeConfig:
    def __init__(self, api_key: str, index_name: str) -> None:
        if not api_key or not index_name:
            raise ValueError("api_key and index_name are required")
        self.client = Pinecone(api_key=api_key)
        self.index = self.client.Index(index_name)

    def get_index(self):
        return self.index

    async def upsert_memories(
        self, records: list[dict[str, Any]], namespace: Optional[str] = None
    ) -> Any:
        kwargs: dict[str, Any] = {"vectors": records}
        if namespace is not None:
            kwargs["namespace"] = namespace
        return await asyncio.to_thread(self.index.upsert, **kwargs)

    async def query_memories(
        self,
        vector: list[float],
        top_k: int = 5,
        namespace: Optional[str] = None,
        include_metadata: bool = True,
    ) -> Any:
        kwargs: dict[str, Any] = {
            "vector": vector,
            "top_k": top_k,
            "include_metadata": include_metadata,
        }
        if namespace is not None:
            kwargs["namespace"] = namespace
        res = await asyncio.to_thread(self.index.query, **kwargs)
        return getattr(res, "matches", res.get("matches", []) if isinstance(res, dict) else [])
