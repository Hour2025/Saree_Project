from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import InvalidTokenError
from pydantic import Field
from sqlalchemy.orm import Session

from app.core.security import decode_access_token
from app.database.connection import get_db
from app.models import User


Db = Annotated[Session, Depends(get_db)]
RecordId = Annotated[int, Field(gt=0, le=2**63 - 1)]
_bearer = HTTPBearer(auto_error=False)


def unauthorized() -> HTTPException:
    return HTTPException(
        status.HTTP_401_UNAUTHORIZED,
        "Invalid or expired credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )


def get_current_user(
    db: Db, credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)]
) -> User:
    if credentials is None:
        raise unauthorized()
    try:
        payload = decode_access_token(credentials.credentials)
        user_id = int(payload["sub"])
    except (InvalidTokenError, TypeError, ValueError, OverflowError):
        raise unauthorized() from None
    if not 0 < user_id <= 2**63 - 1 or type(payload["tv"]) is not int:
        raise unauthorized()
    user = db.get(User, user_id)
    if (
        user is None
        or not user.is_active
        or user.token_version != payload["tv"]
        or user.role != payload["role"]
    ):
        raise unauthorized()
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_driver(user: CurrentUser) -> User:
    if user.role != "driver":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Driver access required")
    return user


def require_admin(user: CurrentUser) -> User:
    if user.role != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Administrator access required")
    return user


Driver = Annotated[User, Depends(require_driver)]
Admin = Annotated[User, Depends(require_admin)]
