import { createClient, RedisClientType } from "redis";

export class RedisManager {
    private client: RedisClientType;
    private connected = false;

    constructor(redisUrl: string) {
        if (!redisUrl) {
            throw new Error("redisUrl is required");
        }
        this.client = createClient({ url: redisUrl });
    }

    private async ensureConnected(): Promise<RedisClientType> {
        if (!this.connected) {
            await this.client.connect();
            this.connected = true;
        }
        return this.client;
    }

    async get(key: string): Promise<string | null> {
        const c = await this.ensureConnected();
        return c.get(key);
    }

    async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
        const c = await this.ensureConnected();
        if (ttlSeconds !== undefined) {
            await c.set(key, value, { EX: ttlSeconds });
        } else {
            await c.set(key, value);
        }
    }

    async delete(key: string): Promise<number> {
        const c = await this.ensureConnected();
        return c.del(key);
    }

    async incr(key: string): Promise<number> {
        const c = await this.ensureConnected();
        return c.incr(key);
    }

    async publish(channel: string, message: string): Promise<number> {
        const c = await this.ensureConnected();
        return c.publish(channel, message);
    }

    async subscribe(
        channel: string,
        handler: (message: string) => void,
    ): Promise<() => Promise<void>> {
        const sub = this.client.duplicate();
        await sub.connect();
        await sub.subscribe(channel, handler);
        return async () => {
            try {
                await sub.unsubscribe(channel);
            } finally {
                await sub.quit();
            }
        };
    }
}
