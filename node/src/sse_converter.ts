import type { Request, Response } from "express";

export class SseManager {
    private closed = false;

    constructor(
        private readonly req: Request,
        private readonly res: Response,
    ) {
        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache");
        res.setHeader("Connection", "keep-alive");
        res.setHeader("X-Accel-Buffering", "no");
        res.flushHeaders();
        this.req.on("close", () => {
            this.closed = true;
        });
    }

    send(event: string, data: unknown): void {
        if (this.closed) return;
        this.res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    }

    ping(comment = "keepalive"): void {
        if (this.closed) return;
        this.res.write(`: ${comment}\n\n`);
    }

    onClose(cb: () => void): void {
        this.req.on("close", cb);
    }

    close(): void {
        if (!this.closed) {
            this.closed = true;
            this.res.end();
        }
    }
}
