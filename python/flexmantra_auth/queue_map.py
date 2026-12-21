from dataclasses import dataclass
from typing import Optional


@dataclass
class QueueBinding:
    type: str
    exchange: str
    exchange_type: str
    queue_name: str
    routing_key: str
    binding_key: str


class QueueMap:
    def __init__(self, extra: Optional[list[QueueBinding]] = None) -> None:
        self._bindings: list[QueueBinding] = [
            QueueBinding(
                type="chat",
                exchange="flexmantra.events",
                exchange_type="topic",
                queue_name="chat_queue",
                routing_key="chat.created",
                binding_key="chat.#",
            ),
            QueueBinding(
                type="meal",
                exchange="flexmantra.events",
                exchange_type="topic",
                queue_name="meal_queue",
                routing_key="meal.detect",
                binding_key="meal.#",
            ),
            QueueBinding(
                type="notification",
                exchange="flexmantra.events",
                exchange_type="topic",
                queue_name="notification_queue",
                routing_key="notification.created",
                binding_key="notification.#",
            ),
            *(extra or []),
        ]

    def get_config(self, event_type: str) -> QueueBinding:
        for b in self._bindings:
            if b.type == event_type:
                return b
        raise KeyError(f"Unknown queue type: {event_type}")

    def get_all(self) -> list[QueueBinding]:
        return list(self._bindings)
