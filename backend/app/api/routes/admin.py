from datetime import date, datetime, time, timezone
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.api.dependencies import Admin, Db, RecordId, require_admin
from app.models import AuditLog, ManualReview, RecognitionRecord, Transaction, User, Vehicle
from app.schemas.admin import (
    AdminVehicleCreate,
    AdminVehicleUpdate,
    AuditLogRead,
    DashboardRead,
    ReportRead,
    ReviewApproval,
    ReviewNotes,
    ReviewRead,
)
from app.schemas.driver import TransactionRead, UserRead, VehicleRead
from app.services import report_service, vehicle_service
from app.services.review_service import resolve_review
from app.utils.plate_normalizer import normalize_egyptian_plate


router = APIRouter(prefix="/admin", tags=["Admin"], dependencies=[Depends(require_admin)])


@router.get("/dashboard", response_model=DashboardRead)
def get_dashboard(db: Db):
    return report_service.dashboard(db)


@router.get("/users", response_model=list[UserRead])
def list_users(db: Db):
    return db.scalars(select(User).order_by(User.id.desc())).all()


def check_owner(db: Session, owner_id: int) -> None:
    owner = db.get(User, owner_id)
    if owner is None:
        raise HTTPException(404, "Owner not found")
    if owner.role != "driver":
        raise HTTPException(422, "Vehicle owner must be a driver")


@router.get("/vehicles", response_model=list[VehicleRead])
def list_vehicles(db: Db):
    return db.scalars(select(Vehicle).order_by(Vehicle.id.desc())).all()


@router.get("/vehicles/{vehicle_id}", response_model=VehicleRead)
def read_vehicle(vehicle_id: RecordId, db: Db):
    return vehicle_service.get_vehicle(db, vehicle_id)


@router.post("/vehicles", response_model=VehicleRead, status_code=status.HTTP_201_CREATED)
def create_vehicle(data: AdminVehicleCreate, db: Db):
    check_owner(db, data.owner_id)
    return vehicle_service.create_vehicle(db, data.owner_id, data)


@router.put("/vehicles/{vehicle_id}", response_model=VehicleRead)
def update_vehicle(vehicle_id: RecordId, data: AdminVehicleUpdate, db: Db):
    vehicle = vehicle_service.get_vehicle(db, vehicle_id, for_update=True)
    if data.owner_id is not None:
        check_owner(db, data.owner_id)
        vehicle.owner_id = data.owner_id
    return vehicle_service.update_vehicle(db, vehicle, data)


@router.delete("/vehicles/{vehicle_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_vehicle(vehicle_id: RecordId, db: Db):
    vehicle = vehicle_service.get_vehicle(db, vehicle_id, for_update=True)
    vehicle_service.delete_vehicle(db, vehicle)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/transactions", response_model=list[TransactionRead])
def list_transactions(
    db: Db,
    plate: Annotated[str | None, Query(min_length=1, max_length=64)] = None,
    status: Literal["SUCCESS", "FAILED", "PENDING"] | None = None,
    date_from: Annotated[date | None, Query(description="First UTC date, inclusive")] = None,
    date_to: Annotated[date | None, Query(description="Last UTC date, inclusive")] = None,
):
    if date_from and date_to and date_from > date_to:
        raise HTTPException(422, "date_from must precede or equal date_to")
    query = select(Transaction)
    if plate is not None:
        normalized = normalize_egyptian_plate(plate)
        if not normalized:
            raise HTTPException(422, "The plate must contain letters or digits")
        query = (
            query.outerjoin(RecognitionRecord, RecognitionRecord.id == Transaction.recognition_id)
            .outerjoin(Vehicle, Vehicle.id == Transaction.vehicle_id)
            .where(func.coalesce(RecognitionRecord.normalized_ocr_text, Vehicle.normalized_plate) == normalized)
        )
    if status:
        query = query.where(Transaction.status == status)
    if date_from:
        query = query.where(Transaction.created_at >= datetime.combine(date_from, time.min, timezone.utc))
    if date_to:
        query = query.where(Transaction.created_at <= datetime.combine(date_to, time.max, timezone.utc))
    return db.scalars(query.order_by(Transaction.created_at.desc(), Transaction.id.desc())).all()


@router.get("/reviews", response_model=list[ReviewRead])
def list_reviews(db: Db):
    query = select(ManualReview).options(joinedload(ManualReview.recognition)).order_by(ManualReview.id.desc())
    return db.scalars(query).all()


@router.post("/reviews/{review_id}/approve", response_model=ReviewRead)
def approve_review(review_id: RecordId, data: ReviewApproval, db: Db, admin: Admin):
    return resolve_review(db, review_id, admin.id, data.corrected_plate, data.notes, approve=True)


@router.post("/reviews/{review_id}/reject", response_model=ReviewRead)
def reject_review(review_id: RecordId, db: Db, admin: Admin, data: ReviewNotes | None = None):
    return resolve_review(db, review_id, admin.id, None, data.notes if data else None, approve=False)


@router.get("/reports", response_model=ReportRead)
def get_reports(db: Db):
    return report_service.reports(db)


@router.get("/audit-logs", response_model=list[AuditLogRead])
def list_audit_logs(db: Db):
    return db.scalars(select(AuditLog).order_by(AuditLog.id.desc())).all()
