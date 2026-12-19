import asyncio
from typing import Optional
from pymongo import MongoClient

from .types import DbUserRecord, UserTokenPayload


class MongoUserLookup:
    def __init__(self, mongo_uri: str, collection_name: str = "users") -> None:
        if not mongo_uri:
            raise ValueError("mongo_uri is required")
        self._client = MongoClient(mongo_uri)
        self._db = self._client.get_default_database()
        self._collection = self._db[collection_name]

    def _find_user(self, user_id: str) -> Optional[DbUserRecord]:
        doc = self._collection.find_one({"user_id": user_id})
        if not doc:
            return None
        return DbUserRecord(
            id=str(doc.get("user_id", doc.get("_id"))),
            email=doc.get("email"),
            name=doc.get("name"),
            premium=bool(doc.get("isPremium", doc.get("premium", False))),
            role=doc.get("role"),
            is_admin=bool(doc.get("isAdmin", False)),
            is_active=bool(doc.get("isActive", True)),
        )

    async def __call__(
        self, user_id: str, _payload: UserTokenPayload
    ) -> Optional[DbUserRecord]:
        return await asyncio.to_thread(self._find_user, user_id)
