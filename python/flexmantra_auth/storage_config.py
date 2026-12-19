import asyncio
import json
import os
from typing import Any, Optional
import boto3


class StorageConfig:
    def __init__(
        self,
        bucket: str,
        region: str = "ap-southeast-2",
        aws_access_key_id: Optional[str] = None,
        aws_secret_access_key: Optional[str] = None,
    ) -> None:
        self.region = region
        self.bucket = bucket
        self.s3 = boto3.client(
            "s3",
            region_name=self.region,
            aws_access_key_id=aws_access_key_id or os.getenv("AWS_ACCESS_KEY_ID"),
            aws_secret_access_key=aws_secret_access_key or os.getenv("AWS_SECRET_ACCESS_KEY"),
        )

    async def upload(
        self, file_bytes: bytes, key: str, content_type: Optional[str] = None
    ) -> str:
        extra_args = {"ContentType": content_type} if content_type else {}
        await asyncio.to_thread(
            self.s3.put_object,
            Bucket=self.bucket,
            Key=key,
            Body=file_bytes,
            **extra_args,
        )
        return f"https://{self.bucket}.s3.{self.region}.amazonaws.com/{key}"

    async def get_json(self, key: str) -> Any:
        def _get():
            resp = self.s3.get_object(Bucket=self.bucket, Key=key)
            return json.loads(resp["Body"].read().decode("utf-8"))

        return await asyncio.to_thread(_get)

    async def put_json(self, key: str, data: Any) -> str:
        body = json.dumps(data).encode("utf-8")
        return await self.upload(body, key, content_type="application/json")
