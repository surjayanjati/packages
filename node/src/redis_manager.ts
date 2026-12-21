import { createClient, RedisClientType } from "redis";

export class RedisManager {
    private client: RedisClientType;
    private connected = false;
    private connectPromise: Promise<void> | null = null;

    constructor(redisUrl: string) {
        if (!redisUrl) {
            throw new Error("redisUrl is required");
        }
        this.client = createClient({ url: redisUrl });
        this.client.on("error", (err: unknown) => {
            console.error("[RedisManager] client error:", err instanceof Error ? err.message : err);
        });
        this.client.on("end", () => {
            this.connected = false;
        });
    }

    private async ensureConnected(): Promise<RedisClientType> {
        if (this.connected && this.client.isOpen) {
            return this.client;
        }
        if (!this.connectPromise) {
            this.connectPromise = this.client
                .connect()
                .then(() => {
                    this.connected = true;
                })
                .finally(() => {
                    this.connectPromise = null;
                });
        }
        await this.connectPromise;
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

    async publishJson(channel: string, payload: unknown): Promise<number> {
        return this.publish(channel, JSON.stringify(payload));
    }

    async subscribe(
        channel: string,
        handler: (message: string) => void,
    ): Promise<() => Promise<void>> {
        const sub = this.client.duplicate();
        sub.on("error", (err: unknown) => {
            console.error("[RedisManager] subscriber error:", err instanceof Error ? err.message : err);
        });
        await sub.connect();
        await sub.subscribe(channel, handler);

        let unsubscribed = false;
        return async () => {
            if (unsubscribed) return;
            unsubscribed = true;
            try {
                if (sub.isOpen) {
                    await sub.unsubscribe(channel);
                }
            } finally {
                if (sub.isOpen) {
                    await sub.quit();
                }
            }
        };
    }

    async subscribeJson<T = unknown>(
        channel: string,
        handler: (payload: T) => void | Promise<void>,
    ): Promise<() => Promise<void>> {
        return this.subscribe(channel, (raw) => {
            try {
                const parsed = JSON.parse(raw) as T;
                void handler(parsed);
            } catch (err: any) {
                console.error(
                    `[RedisManager] failed parsing JSON on channel "${channel}":`,
                    err?.message || err,
                );
            }
        });
    }

    async close(): Promise<void> {
        if (this.client.isOpen) {
            await this.client.quit();
        }
        this.connected = false;
    }
}
