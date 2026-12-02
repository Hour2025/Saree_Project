from fastapi import APIRouter, HTTPException, Response, status
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError

from app.api.dependencies import CurrentUser, Db, unauthorized
from app.core.config import settings
from app.core.security import create_access_token, hash_password, verify_password
from app.database.seed import DEMO_ADMIN_CREDENTIALS, DEMO_DRIVER_CREDENTIALS
from app.models import User, Wallet
from app.schemas.driver import LoginRequest, RegisterRequest, TokenResponse, UserRead, UserUpdate


router = APIRouter()
# Give unknown emails the same bcrypt work factor as registered accounts.
_DUMMY_HASH = "$2b$12$y2wLeZbKflWaIH2ONagPSecJQgU5UWS9vssk5WWhzjUgAsRjIIQdu"


def _save_profile(db: Db, user: User) -> User:
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "Email already registered") from None
    db.refresh(user)
    return user


@router.post("/auth/register", response_model=UserRead, status_code=201, tags=["Auth"])
def register(data: RegisterRequest, db: Db):
    user = User(
        full_name=data.full_name,
        email=data.email,
        phone=data.phone,
        hashed_password=hash_password(data.password),
        role="driver",
        wallet=Wallet(),
    )
    db.add(user)
    return _save_profile(db, user)


@router.post("/auth/login", response_model=TokenResponse, tags=["Auth"])
def login(data: LoginRequest, db: Db):
    user = db.scalar(select(User).where(User.email == data.email))
    valid = verify_password(data.password, user.hashed_password if user else _DUMMY_HASH)
    if not valid or user is None or not user.is_active:
        raise unauthorized()
    if settings.APP_ENV not in ("development", "test") and (data.email, data.password) in (
        DEMO_ADMIN_CREDENTIALS, DEMO_DRIVER_CREDENTIALS
    ):
        raise unauthorized()
    return TokenResponse(access_token=create_access_token(user), user=UserRead.model_validate(user))


@router.post("/auth/logout", status_code=204, tags=["Auth"])
def logout(user: CurrentUser, db: Db):
    db.execute(
        update(User)
        .where(User.id == user.id, User.token_version == user.token_version)
        .values(token_version=User.token_version + 1)
    )
    db.commit()
    return Response(status_code=204)


@router.get("/auth/me", response_model=UserRead, tags=["Auth"])
@router.get("/users/me", response_model=UserRead, tags=["Users"])
def get_profile(user: CurrentUser):
    return user


@router.put("/users/me", response_model=UserRead, tags=["Users"])
def update_profile(data: UserUpdate, user: CurrentUser, db: Db):
    for name, value in data.model_dump(exclude_unset=True).items():
        setattr(user, name, value)
    return _save_profile(db, user)
