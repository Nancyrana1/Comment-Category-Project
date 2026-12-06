"""Request authentication for the per-user CommentIQ space.

Production uses Clerk session tokens verified against Clerk's JWKS endpoint.
Local development can fall back to an ``X-User-Id`` header when
``ALLOW_DEV_AUTH=true`` and no JWKS URL is configured.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv
from fastapi import Header, HTTPException

load_dotenv(Path(__file__).resolve().parent / ".env")


@dataclass
class CurrentUser:
    id: str
    email: str | None = None
    source: str = "dev"


def _jwks_url() -> str | None:
    url = os.getenv("CLERK_JWKS_URL")
    if url:
        return url
    issuer = os.getenv("CLERK_ISSUER")
    if issuer:
        return issuer.rstrip("/") + "/.well-known/jwks.json"
    return None


@lru_cache(maxsize=4)
def _jwks_client(url: str):
    import jwt

    return jwt.PyJWKClient(url)


def _verify_clerk_token(token: str) -> dict:
    jwks_url = _jwks_url()
    if not jwks_url:
        raise HTTPException(
            status_code=503,
            detail=(
                "Clerk token verification is not configured. Set CLERK_JWKS_URL "
                "or CLERK_ISSUER, or use development auth."
            ),
        )
    try:
        import jwt
    except ImportError as error:  # pragma: no cover - dependency error path
        raise HTTPException(
            status_code=503,
            detail="PyJWT is required for Clerk token verification.",
        ) from error

    try:
        signing_key = _jwks_client(jwks_url).get_signing_key_from_jwt(token)
        options = {"verify_aud": False}
        issuer = os.getenv("CLERK_ISSUER")
        if issuer:
            return jwt.decode(
                token,
                signing_key.key,
                algorithms=["RS256"],
                issuer=issuer,
                options=options,
            )
        return jwt.decode(
            token,
            signing_key.key,
            algorithms=["RS256"],
            options=options,
        )
    except Exception as error:  # noqa: BLE001 - surface a clean 401
        raise HTTPException(
            status_code=401,
            detail=f"Invalid Clerk session token: {error}",
        ) from error


def get_current_user(
    authorization: str | None = Header(default=None),
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    x_user_email: str | None = Header(default=None, alias="X-User-Email"),
) -> CurrentUser:
    token = None
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()

    if token and _jwks_url():
        payload = _verify_clerk_token(token)
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Clerk token has no subject.")
        return CurrentUser(
            id=str(user_id),
            email=payload.get("email") or x_user_email,
            source="clerk",
        )

    allow_dev = os.getenv("ALLOW_DEV_AUTH", "true").lower() in {"1", "true", "yes"}
    if allow_dev and not _jwks_url() and x_user_id and x_user_id.strip():
        return CurrentUser(id=x_user_id.strip(), email=x_user_email, source="dev")

    raise HTTPException(
        status_code=401,
        detail=(
            "Sign in is required. Send a Clerk session token or, in development, "
            "an X-User-Id header."
        ),
    )


def optional_current_user(
    authorization: str | None = Header(default=None),
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    x_user_email: str | None = Header(default=None, alias="X-User-Email"),
) -> CurrentUser | None:
    """Like :func:`get_current_user`, but allow anonymous requests.

    A *present* Clerk token is still verified strictly: an invalid token raises
    401 instead of silently producing an anonymous (unsaved) analysis.
    """

    token = None
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()

    if token and _jwks_url():
        payload = _verify_clerk_token(token)
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Clerk token has no subject.")
        return CurrentUser(
            id=str(user_id),
            email=payload.get("email") or x_user_email,
            source="clerk",
        )

    allow_dev = os.getenv("ALLOW_DEV_AUTH", "true").lower() in {"1", "true", "yes"}
    if allow_dev and not _jwks_url() and x_user_id and x_user_id.strip():
        return CurrentUser(id=x_user_id.strip(), email=x_user_email, source="dev")

    return None
