from dataclasses import dataclass
from typing import Optional
from fastapi import HTTPException, Request, status

from .cookie_manager import CookieManager
from .token_manager import TokenManager
from .types import DbUserRecord, UserDbLookup, UserTokenPayload


@dataclass
class AuthContext:
    user: UserTokenPayload
    db_user: Optional[DbUserRecord] = None


class AuthMiddleware:
    def __init__(
        self,
        token_manager: TokenManager,
        cookie_manager: CookieManager,
        user_lookup: Optional[UserDbLookup] = None,
    ) -> None:
        self.token_manager = token_manager
        self.cookie_manager = cookie_manager
        self.user_lookup = user_lookup

    async def authenticate(self, request: Request) -> AuthContext:
        token = self.cookie_manager.get_access_token_from_request(request)
        if not token:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authentication token missing",
            )
        try:
            payload = self.token_manager.verify_access_token(token)
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=str(exc) or "Invalid or expired token",
            ) from exc

        db_user: Optional[DbUserRecord] = None
        if self.user_lookup is not None:
            db_user = await self.user_lookup(payload.id, payload)
            if db_user is None or not db_user.is_active:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="User not found or inactive",
                )

        return AuthContext(user=payload, db_user=db_user)

    async def is_user(self, request: Request) -> AuthContext:
        return await self.authenticate(request)

    async def is_admin(self, request: Request) -> AuthContext:
        ctx = await self.authenticate(request)
        is_admin_flag = (
            (ctx.db_user is not None and (ctx.db_user.is_admin or ctx.db_user.role == "admin"))
            or ctx.user.role == "admin"
        )
        if not is_admin_flag:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Admin access required",
            )
        return ctx

    async def is_premium(self, request: Request) -> AuthContext:
        ctx = await self.authenticate(request)
        has_premium = ctx.db_user.premium if ctx.db_user is not None else ctx.user.premium
        if not has_premium:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Premium subscription required",
            )
        return ctx
