import { NextFunction, Request, Response } from "express";
import { CookieManager } from "./cookie_manager.js";
import { TokenManager } from "./token_manager.js";
import { DbUserRecord, UserDbLookup, UserTokenPayload } from "./types.js";

export interface AuthenticatedRequest extends Request {
    user?: UserTokenPayload;
    dbUser?: DbUserRecord;
}

export class AuthMiddleware {
    constructor(
        private readonly tokenManager: TokenManager,
        private readonly cookieManager: CookieManager,
        private readonly userLookup?: UserDbLookup,
    ) {}

    authenticate = async (
        req: AuthenticatedRequest,
        res: Response,
        next: NextFunction,
    ): Promise<void> => {
        try {
            const token = this.cookieManager.getAccessTokenFromRequest(req);
            if (!token) {
                res.status(401).json({ success: false, message: "Authentication token missing" });
                return;
            }
            const payload = this.tokenManager.verifyAccessToken(token);
            req.user = payload;

            if (this.userLookup) {
                const dbUser = await this.userLookup(payload.id, payload);
                if (!dbUser || dbUser.isActive === false) {
                    res.status(401).json({ success: false, message: "User not found or inactive" });
                    return;
                }
                req.dbUser = dbUser;
            }

            next();
        } catch (error) {
            res.status(401).json({
                success: false,
                message: error instanceof Error ? error.message : "Invalid or expired token",
            });
        }
    };

    isUser = async (
        req: AuthenticatedRequest,
        res: Response,
        next: NextFunction,
    ): Promise<void> => {
        await this.authenticate(req, res, next);
    };

    isAdmin = async (
        req: AuthenticatedRequest,
        res: Response,
        next: NextFunction,
    ): Promise<void> => {
        await this.authenticate(req, res, () => {
            const isAdminFlag =
                req.dbUser?.isAdmin === true ||
                req.dbUser?.role === "admin" ||
                req.user?.role === "admin";

            if (!isAdminFlag) {
                res.status(403).json({ success: false, message: "Admin access required" });
                return;
            }
            next();
        });
    };

    isPremium = async (
        req: AuthenticatedRequest,
        res: Response,
        next: NextFunction,
    ): Promise<void> => {
        await this.authenticate(req, res, () => {
            const hasPremium = req.dbUser?.premium ?? req.user?.premium ?? false;
            if (!hasPremium) {
                res.status(403).json({ success: false, message: "Premium subscription required" });
                return;
            }
            next();
        });
    };
}
