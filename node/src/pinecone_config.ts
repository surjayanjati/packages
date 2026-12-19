import { Pinecone, Index } from "@pinecone-database/pinecone";

export class PineconeConfig {
    private readonly client: Pinecone;
    private readonly indexName: string;

    constructor(apiKey: string, indexName: string) {
        if (!apiKey || !indexName) {
            throw new Error("apiKey and indexName are required");
        }
        this.client = new Pinecone({ apiKey });
        this.indexName = indexName;
    }

    getIndex(): Index {
        return this.client.index(this.indexName);
    }
}
