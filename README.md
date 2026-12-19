# Flexmantra Auth Packages

Modular JWT, refresh token, cookie, and auth middleware packages for **Node.js (Express)** (`@flexmantra/auth`) and **Python (FastAPI)** (`flexmantra-auth`).

---

## 1. `TokenManager`
Handles JWT access tokens (default 1 day), refresh tokens (default 7 days), and payload decoding with `id`, `email`, `name`, `premium`, and `role`.

- **`generateAccessToken` / `generate_access_token`**: Signs a 1-day JWT access token containing user `id`, `email`, `name`, `premium`, and optional `role`.
- **`generateRefreshToken` / `generate_refresh_token`**: Signs a 7-day JWT refresh token for renewing expired access tokens.
- **`generateTokenPair` / `generate_token_pair`**: Generates and returns both `accessToken` and `refreshToken` together.
- **`verifyAccessToken` / `verify_access_token`**: Verifies the access token signature, expiry, and `tokenType`, returning the decoded payload.
- **`verifyRefreshToken` / `verify_refresh_token`**: Verifies the refresh token signature, expiry, and `tokenType`, returning the decoded payload.
- **`decodeToken` / `decode_token`**: Decodes a JWT payload without verifying its signature (useful for inspecting claims).
- **`refreshAccessToken` / `refresh_access_token`**: Verifies a refresh token and issues a fresh 1-day access token with the same user claims.

---

## 2. `CookieManager`
Manages HTTP-only auth cookies and extracts tokens from incoming requests (cookies or `Authorization: Bearer` header).

- **`setAuthCookies` / `set_auth_cookies`**: Sets `access_token` (1 day) and optional `refresh_token` (7 days) as HTTP-only cookies on the response.
- **`clearAuthCookies` / `clear_auth_cookies`**: Deletes both `access_token` and `refresh_token` cookies from the response.
- **`getAccessTokenFromRequest` / `get_access_token_from_request`**: Extracts the access token from the `Authorization: Bearer` header or the `access_token` cookie.
- **`getRefreshTokenFromRequest` / `get_refresh_token_from_request`**: Extracts the refresh token from the `refresh_token` cookie.

---

## 3. `AuthMiddleware`
Express middleware / FastAPI dependencies that verify tokens, optionally check the user in your database via `userLookup`, and enforce access rules.

- **`authenticate`**: Verifies the access token, optionally fetches the user from the DB to ensure they exist and are active, and attaches user context.
- **`isUser` / `is_user`**: Alias for `authenticate` — ensures the request belongs to a valid, active authenticated user.
- **`isAdmin` / `is_admin`**: Runs `authenticate` and checks `isAdmin` or `role === "admin"` (from DB record or token), returning `403` if not an admin.
- **`isPremium` / `is_premium`**: Runs `authenticate` and checks `premium === true` (from DB record or token), returning `403` if not a premium user.

---

## 4. `MongoUserLookup`
Built-in MongoDB user lookup adapter so any service can verify users against the `users` collection without duplicating `UserModel`.

- **`MongoUserLookup(mongoUri, collectionName="users")`**: Connects to MongoDB and queries `{ user_id }` to return `DbUserRecord` (`id`, `email`, `name`, `premium`, `role`, `isAdmin`, `isActive`). Pass `.lookup` (Node) or the instance itself (Python) as `userLookup` to `AuthMiddleware`.

---

## 5. `RedisManager` & `LeakyBucketLimiter`
Modular Redis client wrapper and leaky-bucket rate-limiting middleware for FastAPI (`Depends`) and Express.

- **`RedisManager(redisUrl)`**: Async Redis helper with `get`, `set`, `delete`, and `incr` methods.
- **`LeakyBucketLimiter(redisManager, capacity=10, leakRatePerSec=1.0)`**: Tracks per-IP/path water level in Redis and rejects excess bursts with `429 Too Many Requests`.

---

## 6. `MongoConfig` & `PineconeConfig`
Shared database and vector-store configuration classes.

- **`MongoConfig(mongoUri, dbName?)`**: Connects to MongoDB and exposes `getCollection` / `get_collection` and `close`.
- **`PineconeConfig(apiKey, indexName)`**: Initializes the Pinecone client and exposes `getIndex` / `get_index`.
