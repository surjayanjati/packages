import jwt, { SignOptions } from "jsonwebtoken";
import { TokenConfig, UserTokenPayload } from "./types.js";

const ONE_DAY_SECONDS = 24 * 60 * 60;
const SEVEN_DAYS_SECONDS = 7 * 24 * 60 * 60;

export class TokenManager {
    private readonly accessSecret: string;
    private readonly refreshSecret: string;
    private readonly accessExpiresIn: string | number;
    private readonly refreshExpiresIn: string | number;

    constructor(config: TokenConfig) {
        if (!config.accessSecret || !config.refreshSecret) {
            throw new Error("accessSecret and refreshSecret are required");
        }
        this.accessSecret = config.accessSecret;
        this.refreshSecret = config.refreshSecret;
        this.accessExpiresIn = config.accessExpiresIn ?? ONE_DAY_SECONDS;
        this.refreshExpiresIn = config.refreshExpiresIn ?? SEVEN_DAYS_SECONDS;
    }

    generateAccessToken(payload: Omit<UserTokenPayload, "tokenType" | "iat" | "exp">): string {
        const tokenPayload: UserTokenPayload = {
            id: payload.id,
            email: payload.email,
            name: payload.name,
            premium: payload.premium,
            role: payload.role,
            tokenType: "access",
        };
        return jwt.sign(tokenPayload, this.accessSecret, {
            expiresIn: this.accessExpiresIn as SignOptions["expiresIn"],
        });
    }

    generateRefreshToken(payload: Omit<UserTokenPayload, "tokenType" | "iat" | "exp">): string {
        const tokenPayload: UserTokenPayload = {
            id: payload.id,
            email: payload.email,
            name: payload.name,
            premium: payload.premium,
            role: payload.role,
            tokenType: "refresh",
        };
        return jwt.sign(tokenPayload, this.refreshSecret, {
            expiresIn: this.refreshExpiresIn as SignOptions["expiresIn"],
        });
    }

    generateTokenPair(payload: Omit<UserTokenPayload, "tokenType" | "iat" | "exp">): {
        accessToken: string;
        refreshToken: string;
    } {
        return {
            accessToken: this.generateAccessToken(payload),
            refreshToken: this.generateRefreshToken(payload),
        };
    }

    verifyAccessToken(token: string): UserTokenPayload {
        const decoded = jwt.verify(token, this.accessSecret) as UserTokenPayload;
        if (decoded.tokenType && decoded.tokenType !== "access") {
            throw new Error("Invalid token type: expected access token");
        }
        return decoded;
    }

    verifyRefreshToken(token: string): UserTokenPayload {
        const decoded = jwt.verify(token, this.refreshSecret) as UserTokenPayload;
        if (decoded.tokenType && decoded.tokenType !== "refresh") {
            throw new Error("Invalid token type: expected refresh token");
        }
        return decoded;
    }

    decodeToken(token: string): UserTokenPayload | null {
        const decoded = jwt.decode(token);
        if (!decoded || typeof decoded === "string") {
            return null;
        }
        return decoded as UserTokenPayload;
    }

    refreshAccessToken(refreshToken: string): string {
        const payload = this.verifyRefreshToken(refreshToken);
        return this.generateAccessToken({
            id: payload.id,
            email: payload.email,
            name: payload.name,
            premium: payload.premium,
            role: payload.role,
        });
    }
}
