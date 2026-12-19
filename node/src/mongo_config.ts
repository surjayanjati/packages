import { MongoClient, Db, Collection, Document } from "mongodb";
import mongoose from "mongoose";

export class MongoConfig {
    private client: MongoClient;
    private db: Db | null = null;

    constructor(
        private readonly mongoUri: string,
        private readonly dbName?: string,
    ) {
        if (!mongoUri) {
            throw new Error("mongoUri is required");
        }
        this.client = new MongoClient(mongoUri);
    }

    async connect(): Promise<Db> {
        if (!this.db) {
            await this.client.connect();
            this.db = this.dbName ? this.client.db(this.dbName) : this.client.db();
        }
        return this.db;
    }

    async getCollection(name: string): Promise<Collection<Document>> {
        const db = await this.connect();
        return db.collection(name);
    }

    async close(): Promise<void> {
        await this.client.close();
        this.db = null;
    }

    async connectMongoose(): Promise<typeof mongoose> {
        return mongoose.connect(this.mongoUri);
    }

    async disconnectMongoose(): Promise<void> {
        await mongoose.disconnect();
    }
}
