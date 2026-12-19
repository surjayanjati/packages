import { NextFunction, Request, Response } from "express";
import { RedisManager } from "./redis_manager.js";

export interface LeakyBucketOptions {
    capacity?: number;
    leakRatePerSec?: number;
    keyPrefix?: string;
    keyGenerator?: (req: Request) => string;
}

export class LeakyBucketLimiter {
    private readonly capacity: number;
    private readonly leakRatePerSec: number;
    private readonly keyPrefix: string;
    private readonly keyGenerator: (req: Request) => string;

    constructor(
        private readonly redis: RedisManager,
        options: LeakyBucketOptions = {},
    ) {
        this.capacity = options.capacity ?? 10;
        this.leakRatePerSec = options.leakRatePerSec ?? 1.0;
        this.keyPrefix = options.keyPrefix ?? "leaky_bucket";
        this.keyGenerator =
            options.keyGenerator ??
            ((req) => `${this.keyPrefix}:${req.ip ?? "unknown"}:${req.path}`);
    }

    middleware = async (
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> => {
        try {
            const key = this.keyGenerator(req);
            const now = Date.now() / 1000;

            const raw = await this.redis.get(key);
            let water = 0;
            let lastTime = now;
            if (raw) {
                const [w, t] = raw.split(":");
                water = parseFloat(w);
                lastTime = parseFloat(t);
            }

            const elapsed = Math.max(0, now - lastTime);
            water = Math.max(0, water - elapsed * this.leakRatePerSec);

            if (water + 1 > this.capacity) {
                res.status(429).json({
                    success: false,
                    message: "Rate limit exceeded (leaky bucket full)",
                });
                return;
            }

            water += 1;
            const ttl = Math.max(1, Math.ceil(this.capacity / this.leakRatePerSec) + 1);
            await this.redis.set(key, `${water}:${now}`, ttl);
            next();
        } catch (err) {
            next(err);
        }
    };
}
