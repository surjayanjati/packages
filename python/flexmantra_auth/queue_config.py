import asyncio
import json
import os
from typing import Any, Optional
import boto3


class QueueConfig:
    def __init__(
        self,
        queue_url: str,
        region: str = "ap-southeast-2",
        aws_access_key_id: Optional[str] = None,
        aws_secret_access_key: Optional[str] = None,
    ) -> None:
        if not queue_url:
            raise ValueError("queue_url is required")
        self.queue_url = queue_url
        self.sqs = boto3.client(
            "sqs",
            region_name=region,
            aws_access_key_id=aws_access_key_id or os.getenv("AWS_ACCESS_KEY_ID"),
            aws_secret_access_key=aws_secret_access_key or os.getenv("AWS_SECRET_ACCESS_KEY"),
        )

    async def send_message(self, payload: dict[str, Any]) -> dict[str, Any]:
        return await asyncio.to_thread(
            self.sqs.send_message,
            QueueUrl=self.queue_url,
            MessageBody=json.dumps(payload),
        )
