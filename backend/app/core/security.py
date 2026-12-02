from datetime import timedelta

import bcrypt
import jwt

from app.core.config import settings
from app.models import User
from app.models.common import utc_now


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("ascii")


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("ascii"))
    except (ValueError, UnicodeError):
        return False


def create_access_token(user: User) -> str:
    issued_at = utc_now()
    return jwt.encode(
        {
            "sub": str(user.id),
            "role": user.role,
            "tv": user.token_version,
            "iat": issued_at,
            "exp": issued_at + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
        },
        settings.SECRET_KEY,
        algorithm="HS256",
    )


def decode_access_token(token: str) -> dict:
    return jwt.decode(
        token,
        settings.SECRET_KEY,
        algorithms=["HS256"],
        options={"require": ["sub", "role", "tv", "iat", "exp"]},
    )
