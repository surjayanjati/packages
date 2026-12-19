from dataclasses import dataclass
from typing import Awaitable, Callable, Literal, Optional


@dataclass
class UserTokenPayload:
    id: str
    email: str
    name: str
    premium: bool
    role: Optional[str] = None
    token_type: Literal["access", "refresh"] = "access"
    iat: Optional[int] = None
    exp: Optional[int] = None


@dataclass
class DbUserRecord:
    id: str
    email: Optional[str] = None
    name: Optional[str] = None
    premium: bool = False
    role: Optional[str] = None
    is_admin: bool = False
    is_active: bool = True


UserDbLookup = Callable[[str, UserTokenPayload], Awaitable[Optional[DbUserRecord]]]
