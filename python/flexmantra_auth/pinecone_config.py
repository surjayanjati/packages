from pinecone import Pinecone


class PineconeConfig:
    def __init__(self, api_key: str, index_name: str) -> None:
        if not api_key or not index_name:
            raise ValueError("api_key and index_name are required")
        self.client = Pinecone(api_key=api_key)
        self.index = self.client.Index(index_name)

    def get_index(self):
        return self.index
