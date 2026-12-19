from typing import Any
from pymongo import MongoClient


class MongoConfig:
    def __init__(self, mongo_uri: str, db_name: str | None = None) -> None:
        if not mongo_uri:
            raise ValueError("mongo_uri is required")
        self.client: MongoClient[Any] = MongoClient(mongo_uri)
        self.db = self.client[db_name] if db_name else self.client.get_default_database()

    def get_collection(self, name: str):
        return self.db[name]

    def close(self) -> None:
        self.client.close()
