from datetime import datetime, timedelta, timezone
from typing import Any, Optional
import jwt

from .types import UserTokenPayload

ONE_DAY_SECONDS = 24 * 60 * 60
SEVEN_DAYS_SECONDS = 7 * 24 * 60 * 60


class TokenManager:
    def __init__(
        self,
        access_secret: str,
        refresh_secret: str,
        access_expires_seconds: int = ONE_DAY_SECONDS,
        refresh_expires_seconds: int = SEVEN_DAYS_SECONDS,
        algorithm: str = "HS256",
    ) -> None:
        if not access_secret or not refresh_secret:
            raise ValueError("access_secret and refresh_secret are required")
        self.access_secret = access_secret
        self.refresh_secret = refresh_secret
        self.access_expires_seconds = access_expires_seconds
        self.refresh_expires_seconds = refresh_expires_seconds
        self.algorithm = algorithm

    def _build_claims(
        self,
        *,
        id: str,
        email: str,
        name: str,
        premium: bool,
        role: Optional[str],
        token_type: str,
        expires_seconds: int,
    ) -> dict[str, Any]:
        now = datetime.now(timezone.utc)
        claims: dict[str, Any] = {
            "id": id,
            "email": email,
            "name": name,
            "premium": premium,
            "tokenType": token_type,
            "iat": int(now.timestamp()),
            "exp": int((now + timedelta(seconds=expires_seconds)).timestamp()),
        }
        if role is not None:
            claims["role"] = role
        return claims

    def generate_access_token(
        self,
        *,
        id: str,
        email: str,
        name: str,
        premium: bool,
        role: Optional[str] = None,
    ) -> str:
        claims = self._build_claims(
            id=id,
            email=email,
            name=name,
            premium=premium,
            role=role,
            token_type="access",
            expires_seconds=self.access_expires_seconds,
        )
        return jwt.encode(claims, self.access_secret, algorithm=self.algorithm)

    def generate_refresh_token(
        self,
        *,
        id: str,
        email: str,
        name: str,
        premium: bool,
        role: Optional[str] = None,
    ) -> str:
        claims = self._build_claims(
            id=id,
            email=email,
            name=name,
            premium=premium,
            role=role,
            token_type="refresh",
            expires_seconds=self.refresh_expires_seconds,
        )
        return jwt.encode(claims, self.refresh_secret, algorithm=self.algorithm)

    def generate_token_pair(
        self,
        *,
        id: str,
        email: str,
        name: str,
        premium: bool,
        role: Optional[str] = None,
    ) -> dict[str, str]:
        return {
            "access_token": self.generate_access_token(
                id=id, email=email, name=name, premium=premium, role=role
            ),
            "refresh_token": self.generate_refresh_token(
                id=id, email=email, name=name, premium=premium, role=role
            ),
        }

    def _to_payload(self, decoded: dict[str, Any]) -> UserTokenPayload:
        return UserTokenPayload(
            id=str(decoded["id"]),
            email=str(decoded["email"]),
            name=str(decoded["name"]),
            premium=bool(decoded.get("premium", False)),
            role=decoded.get("role"),
            token_type=decoded.get("tokenType", "access"),
            iat=decoded.get("iat"),
            exp=decoded.get("exp"),
        )

    def verify_access_token(self, token: str) -> UserTokenPayload:
        decoded = jwt.decode(token, self.access_secret, algorithms=[self.algorithm])
        if decoded.get("tokenType") and decoded.get("tokenType") != "access":
            raise ValueError("Invalid token type: expected access token")
        return self._to_payload(decoded)

    def verify_refresh_token(self, token: str) -> UserTokenPayload:
        decoded = jwt.decode(token, self.refresh_secret, algorithms=[self.algorithm])
        if decoded.get("tokenType") and decoded.get("tokenType") != "refresh":
            raise ValueError("Invalid token type: expected refresh token")
        return self._to_payload(decoded)

    def decode_token(self, token: str) -> Optional[UserTokenPayload]:
        try:
            decoded = jwt.decode(token, options={"verify_signature": False})
            return self._to_payload(decoded)
        except Exception:
            return None

    def refresh_access_token(self, refresh_token: str) -> str:
        payload = self.verify_refresh_token(refresh_token)
        return self.generate_access_token(
            id=payload.id,
            email=payload.email,
            name=payload.name,
            premium=payload.premium,
            role=payload.role,
        )
