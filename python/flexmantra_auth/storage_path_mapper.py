import time
from typing import Optional


class StoragePathMapper:
    def __init__(self, custom_map: Optional[dict[str, str]] = None) -> None:
        self.folder_map: dict[str, str] = {
            "meals": "meals",
            "documents": "documents",
            "avatars": "avatars",
            "uploads": "uploads",
            **(custom_map or {}),
        }

    def get_path(self, key: str, user_id: str, filename: str) -> str:
        folder = self.folder_map.get(key, key)
        return f"{user_id}/{folder}/{int(time.time() * 1000)}-{filename}"
