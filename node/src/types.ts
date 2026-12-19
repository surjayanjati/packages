export interface UserTokenPayload {
    id: string;
    email: string;
    name: string;
    premium: boolean;
    role?: string;
    tokenType?: "access" | "refresh";
    iat?: number;
    exp?: number;
}

export interface TokenConfig {
    accessSecret: string;
    refreshSecret: string;
    accessExpiresIn?: string | number;
    refreshExpiresIn?: string | number;
}

export interface CookieConfig {
    accessCookieName?: string;
    refreshCookieName?: string;
    httpOnly?: boolean;
    secure?: boolean;
    sameSite?: "lax" | "strict" | "none";
    path?: string;
    domain?: string;
    accessMaxAgeMs?: number;
    refreshMaxAgeMs?: number;
}

export interface DbUserRecord {
    id: string;
    email?: string;
    name?: string;
    premium?: boolean;
    role?: string;
    isAdmin?: boolean;
    isActive?: boolean;
}

export type UserDbLookup = (
    userId: string,
    payload: UserTokenPayload,
) => Promise<DbUserRecord | null>;
