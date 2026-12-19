from dataclasses import dataclass
from datetime import datetime, timezone
import json
from typing import Any, Generic, Optional, TypeVar

T = TypeVar("T")


@dataclass
class EventEnvelope(Generic[T]):
    eventType: str
    timestamp: str
    data: T


class QueuePayloadUtils:
    @staticmethod
    def build(event_type: str, data: dict[str, Any]) -> dict[str, Any]:
        return {
            "eventType": event_type,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "data": data,
        }

    @staticmethod
    def extract(raw: str | bytes | dict[str, Any]) -> EventEnvelope[dict[str, Any]]:
        if isinstance(raw, bytes):
            parsed = json.loads(raw.decode("utf-8"))
        elif isinstance(raw, str):
            parsed = json.loads(raw)
        else:
            parsed = raw

        return EventEnvelope(
            eventType=str(parsed.get("eventType", "unknown")),
            timestamp=str(parsed.get("timestamp", datetime.now(timezone.utc).isoformat())),
            data=parsed.get("data", parsed),
        )
