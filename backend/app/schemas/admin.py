from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.api.dependencies import RecordId
from app.schemas.driver import Money, Plate, VehicleCreate, VehicleUpdate
from app.schemas.recognition import RecognitionRead


class AdminVehicleCreate(VehicleCreate):
    owner_id: RecordId


class AdminVehicleUpdate(VehicleUpdate):
    owner_id: RecordId | None = None

    @field_validator("owner_id")
    @classmethod
    def require_supplied_owner(cls, value: int | None) -> int:
        if value is None:
            raise ValueError("owner_id cannot be null")
        return value


class ReviewNotes(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    notes: str | None = Field(default=None, max_length=4000)


class ReviewApproval(ReviewNotes):
    corrected_plate: Plate


class ReviewRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    recognition_id: int
    original_ai_text: str
    corrected_plate: str | None
    decision: Literal["PENDING", "APPROVED", "REJECTED"]
    reviewer_id: int | None
    notes: str | None
    created_at: datetime
    reviewed_at: datetime | None
    recognition: RecognitionRead


class AuditLogRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    actor_id: int | None
    action: str
    target_type: str
    target_id: int | None
    details: str | None
    created_at: datetime


class DailyRevenue(BaseModel):
    day: date
    revenue: Money


class VehicleTraffic(BaseModel):
    vehicle_type: str
    passages: int


class DashboardRead(BaseModel):
    total_users: int
    total_vehicles: int
    total_transactions: int
    pending_reviews: int
    total_revenue: Money
    daily_revenue: list[DailyRevenue] = Field(description="Last seven UTC dates, including today.")
    traffic_by_vehicle_type: list[VehicleTraffic] = Field(description="Open gate decisions by vehicle type.")


class GateTraffic(BaseModel):
    toll_location_id: int
    name: str
    recognitions: int
    passages: int


class ConfidenceStats(BaseModel):
    average: float | None
    threshold: float
    below_threshold: int
    at_or_above_threshold: int


class ReportRead(BaseModel):
    total_revenue: Money
    total_recognitions: int
    traffic_by_gate: list[GateTraffic]
    payment_breakdown: dict[str, int] = Field(description="Toll payment attempt counts by status.")
    ai_confidence: ConfidenceStats
