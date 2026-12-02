from datetime import datetime
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    Field,
    PlainSerializer,
    StringConstraints,
    ValidationInfo,
    field_validator,
)

from app.utils.plate_normalizer import normalize_egyptian_plate


class RequestModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class RecordModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]
Email = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, to_lower=True, max_length=254, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$"
    ),
]
Phone = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=32)]
VehicleType = Literal["sedan", "microbus", "light_truck", "heavy_truck"]
Money = Annotated[Decimal, PlainSerializer(float, return_type=float, when_used="json")]


def _check_password_bytes(value: str) -> str:
    if len(value.encode("utf-8")) > 72:
        raise ValueError("bcrypt supports up to 72 UTF-8 bytes")
    return value


Password = Annotated[str, Field(max_length=72), AfterValidator(_check_password_bytes)]


class RegisterRequest(RequestModel):
    full_name: Name
    email: Email
    phone: Phone | None = None
    password: Annotated[Password, Field(min_length=8)]


class LoginRequest(RequestModel):
    email: Email
    password: Annotated[Password, Field(min_length=1)]


class UserUpdate(RequestModel):
    full_name: Name | None = None
    email: Email | None = None
    phone: Phone | None = None

    @field_validator("full_name", "email")
    @classmethod
    def require_value_when_present(cls, value: str | None, info: ValidationInfo) -> str:
        if value is None:
            raise ValueError(f"{info.field_name} cannot be null")
        return value


class UserRead(RecordModel):
    id: int
    full_name: str
    email: str
    phone: str | None
    role: Literal["admin", "driver"]
    is_active: bool
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    user: UserRead


def _check_plate(value: str) -> str:
    if not normalize_egyptian_plate(value):
        raise ValueError("Plate must contain a letter or number")
    return value


ShortText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=64)]
Plate = Annotated[ShortText, AfterValidator(_check_plate)]
ModelName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]


class VehicleCreate(RequestModel):
    plate_number: Plate
    vehicle_type: VehicleType
    color: ShortText
    model: ModelName


class VehicleUpdate(RequestModel):
    plate_number: Plate | None = None
    vehicle_type: VehicleType | None = None
    color: ShortText | None = None
    model: ModelName | None = None

    @field_validator("plate_number", "vehicle_type", "color", "model")
    @classmethod
    def require_value_when_present(cls, value: str | None, info: ValidationInfo) -> str:
        if value is None:
            raise ValueError(f"{info.field_name} cannot be null")
        return value


class VehicleRead(RecordModel):
    id: int
    owner_id: int
    plate_number: str
    normalized_plate: str
    vehicle_type: VehicleType
    color: str
    model: str
    created_at: datetime


class TopUpRequest(RequestModel):
    amount: Annotated[Decimal, Field(gt=0, max_digits=12, decimal_places=2, allow_inf_nan=False)]


class WalletRead(RecordModel):
    id: int
    user_id: int
    balance: Money
    updated_at: datetime


class TollFeeRead(RecordModel):
    vehicle_type: VehicleType
    amount: Money


class TollRead(RecordModel):
    id: int
    name: str
    highway: str
    is_active: bool
    fees: list[TollFeeRead] = Field(validation_alias="toll_fees")


class TransactionRead(RecordModel):
    id: int
    wallet_id: int
    vehicle_id: int | None
    toll_location_id: int | None
    recognition_id: int | None
    transaction_type: Literal["TOLL_PAYMENT", "TOP_UP"]
    amount: Money
    status: Literal["SUCCESS", "FAILED", "PENDING"]
    failure_reason: str | None
    created_at: datetime


class NotificationRead(RecordModel):
    id: int
    user_id: int
    title: str
    message: str
    is_read: bool
    created_at: datetime
