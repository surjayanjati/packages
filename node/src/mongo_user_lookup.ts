import { MongoClient, Collection, Document } from "mongodb";
import { DbUserRecord, UserDbLookup } from "./types.js";

export class MongoUserLookup {
    private client: MongoClient | null = null;
    private collection: Collection<Document> | null = null;

    constructor(
        private readonly mongoUri: string,
        private readonly collectionName: string = "users",
    ) {
        if (!mongoUri) {
            throw new Error("mongoUri is required");
        }
    }

    private async getCollection(): Promise<Collection<Document>> {
        if (!this.client) {
            this.client = new MongoClient(this.mongoUri);
            await this.client.connect();
            this.collection = this.client.db().collection(this.collectionName);
        }
        return this.collection!;
    }

    lookup: UserDbLookup = async (userId: string): Promise<DbUserRecord | null> => {
        const col = await this.getCollection();
        const doc = await col.findOne({ user_id: userId });
        if (!doc) return null;

        return {
            id: String(doc.user_id ?? doc._id),
            ...(doc.email ? { email: String(doc.email) } : {}),
            ...(doc.name ? { name: String(doc.name) } : {}),
            premium: Boolean(doc.isPremium ?? doc.premium ?? false),
            ...(doc.role ? { role: String(doc.role) } : {}),
            isAdmin: Boolean(doc.isAdmin ?? false),
            isActive: doc.isActive !== false,
        };
    };
}
