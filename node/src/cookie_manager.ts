import { CookieOptions, Request, Response } from "express";
import { CookieConfig } from "./types.js";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export class CookieManager {
    readonly accessCookieName: string;
    readonly refreshCookieName: string;
    private readonly baseOptions: CookieOptions;
    private readonly accessMaxAgeMs: number;
    private readonly refreshMaxAgeMs: number;

    constructor(config: CookieConfig = {}) {
        this.accessCookieName = config.accessCookieName ?? "access_token";
        this.refreshCookieName = config.refreshCookieName ?? "refresh_token";
        this.accessMaxAgeMs = config.accessMaxAgeMs ?? ONE_DAY_MS;
        this.refreshMaxAgeMs = config.refreshMaxAgeMs ?? SEVEN_DAYS_MS;
        this.baseOptions = {
            httpOnly: config.httpOnly ?? true,
            secure: config.secure ?? process.env.NODE_ENV === "production",
            sameSite: config.sameSite ?? "lax",
            path: config.path ?? "/",
            ...(config.domain ? { domain: config.domain } : {}),
        };
    }

    setAuthCookies(
        res: Response,
        tokens: { accessToken: string; refreshToken?: string },
    ): void {
        res.cookie(this.accessCookieName, tokens.accessToken, {
            ...this.baseOptions,
            maxAge: this.accessMaxAgeMs,
        });
        if (tokens.refreshToken) {
            res.cookie(this.refreshCookieName, tokens.refreshToken, {
                ...this.baseOptions,
                maxAge: this.refreshMaxAgeMs,
            });
        }
    }

    clearAuthCookies(res: Response): void {
        res.clearCookie(this.accessCookieName, this.baseOptions);
        res.clearCookie(this.refreshCookieName, this.baseOptions);
    }

    getAccessTokenFromRequest(req: Request): string | null {
        return this.extractCookieOrBearer(req, this.accessCookieName);
    }

    getRefreshTokenFromRequest(req: Request): string | null {
        return this.extractCookie(req, this.refreshCookieName);
    }

    private extractCookieOrBearer(req: Request, cookieName: string): string | null {
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith("Bearer ")) {
            return authHeader.slice(7).trim();
        }
        return this.extractCookie(req, cookieName);
    }

    private extractCookie(req: Request, cookieName: string): string | null {
        const parsedCookies = (req as Request & { cookies?: Record<string, string> }).cookies;
        if (parsedCookies && parsedCookies[cookieName]) {
            return parsedCookies[cookieName];
        }
        const rawCookieHeader = req.headers.cookie;
        if (!rawCookieHeader) return null;

        for (const pair of rawCookieHeader.split(";")) {
            const [key, ...rest] = pair.trim().split("=");
            if (key === cookieName) {
                return decodeURIComponent(rest.join("="));
            }
        }
        return null;
    }
}
