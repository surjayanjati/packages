import json
from typing import Any, Awaitable, Callable, Optional
import aio_pika


class RabbitMQConfig:
    def __init__(self, rabbitmq_url: str) -> None:
        if not rabbitmq_url:
            raise ValueError("rabbitmq_url is required")
        self.rabbitmq_url = rabbitmq_url
        self._connection: Optional[aio_pika.abc.AbstractRobustConnection] = None
        self._channel: Optional[aio_pika.abc.AbstractChannel] = None

    async def connect(self) -> aio_pika.abc.AbstractChannel:
        if self._connection is None or self._connection.is_closed:
            self._connection = await aio_pika.connect_robust(self.rabbitmq_url)
            self._channel = await self._connection.channel()
        return self._channel  # type: ignore[return-value]

    async def setup_exchange_and_queue(
        self,
        exchange: str,
        queue_name: str,
        binding_key: str,
        exchange_type: str = "topic",
    ) -> None:
        channel = await self.connect()
        ex = await channel.declare_exchange(
            exchange, aio_pika.ExchangeType(exchange_type), durable=True
        )
        q = await channel.declare_queue(queue_name, durable=True)
        await q.bind(ex, routing_key=binding_key)

    async def publish(
        self,
        exchange: str,
        routing_key: str,
        payload: dict[str, Any],
        exchange_type: str = "topic",
    ) -> None:
        channel = await self.connect()
        ex = await channel.declare_exchange(
            exchange, aio_pika.ExchangeType(exchange_type), durable=True
        )
        msg = aio_pika.Message(
            body=json.dumps(payload).encode("utf-8"),
            delivery_mode=aio_pika.DeliveryMode.PERSISTENT,
            content_type="application/json",
        )
        await ex.publish(msg, routing_key=routing_key)

    async def consume(
        self,
        queue_name: str,
        handler: Callable[[dict[str, Any]], Awaitable[None]],
    ) -> None:
        channel = await self.connect()
        queue = await channel.declare_queue(queue_name, durable=True)
        async with queue.iterator() as queue_iter:
            async for message in queue_iter:
                async with message.process():
                    data = json.loads(message.body.decode("utf-8"))
                    await handler(data)

    async def close(self) -> None:
        if self._connection and not self._connection.is_closed:
            await self._connection.close()
