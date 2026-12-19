from typing import Literal, Optional
from fastapi import Request, Response

ONE_DAY_SECONDS = 24 * 60 * 60
SEVEN_DAYS_SECONDS = 7 * 24 * 60 * 60


class CookieManager:
    def __init__(
        self,
        access_cookie_name: str = "access_token",
        refresh_cookie_name: str = "refresh_token",
        http_only: bool = True,
        secure: bool = False,
        same_site: Literal["lax", "strict", "none"] = "lax",
        path: str = "/",
        domain: Optional[str] = None,
        access_max_age: int = ONE_DAY_SECONDS,
        refresh_max_age: int = SEVEN_DAYS_SECONDS,
    ) -> None:
        self.access_cookie_name = access_cookie_name
        self.refresh_cookie_name = refresh_cookie_name
        self.http_only = http_only
        self.secure = secure
        self.same_site = same_site
        self.path = path
        self.domain = domain
        self.access_max_age = access_max_age
        self.refresh_max_age = refresh_max_age

    def set_auth_cookies(
        self,
        response: Response,
        *,
        access_token: str,
        refresh_token: Optional[str] = None,
    ) -> None:
        response.set_cookie(
            key=self.access_cookie_name,
            value=access_token,
            httponly=self.http_only,
            secure=self.secure,
            samesite=self.same_site,
            path=self.path,
            domain=self.domain,
            max_age=self.access_max_age,
        )
        if refresh_token:
            response.set_cookie(
                key=self.refresh_cookie_name,
                value=refresh_token,
                httponly=self.http_only,
                secure=self.secure,
                samesite=self.same_site,
                path=self.path,
                domain=self.domain,
                max_age=self.refresh_max_age,
            )

    def clear_auth_cookies(self, response: Response) -> None:
        response.delete_cookie(
            key=self.access_cookie_name, path=self.path, domain=self.domain
        )
        response.delete_cookie(
            key=self.refresh_cookie_name, path=self.path, domain=self.domain
        )

    def get_access_token_from_request(self, request: Request) -> Optional[str]:
        auth_header = request.headers.get("authorization")
        if auth_header and auth_header.startswith("Bearer "):
            return auth_header[7:].strip()
        return request.cookies.get(self.access_cookie_name)

    def get_refresh_token_from_request(self, request: Request) -> Optional[str]:
        return request.cookies.get(self.refresh_cookie_name)
