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
        self, records: list[dict[str, Any]], namespace: Optional[str] = None, **kwargs: Any
    ) -> Any:
        params: dict[str, Any] = {"vectors": records, **kwargs}
        if namespace is not None:
            params["namespace"] = namespace
        return await asyncio.to_thread(self.index.upsert, **params)

    async def query_memories(
        self,
        dense_vector: Optional[list[float]] = None,
        sparse_vector: Optional[dict[str, Any]] = None,
        vector: Optional[list[float]] = None,
        top_k: int = 5,
        namespace: Optional[str] = None,
        include_metadata: bool = True,
        **kwargs: Any,
    ) -> Any:
        vec = dense_vector if dense_vector is not None else vector
        params: dict[str, Any] = {
            "vector": vec,
            "top_k": top_k,
            "include_metadata": include_metadata,
            **kwargs,
        }
        if sparse_vector is not None:
            params["sparse_vector"] = sparse_vector
        if namespace is not None:
            params["namespace"] = namespace
        res = await asyncio.to_thread(self.index.query, **params)
        return getattr(res, "matches", res.get("matches", []) if isinstance(res, dict) else [])
