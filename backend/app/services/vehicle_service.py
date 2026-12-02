from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database.connection import reserve_sqlite_writer
from app.models import Vehicle
from app.schemas.driver import VehicleCreate, VehicleUpdate
from app.utils.plate_normalizer import normalize_egyptian_plate


def get_vehicle(
    db: Session, vehicle_id: int, *, owner_id: int | None = None, for_update: bool = False
) -> Vehicle:
    query = select(Vehicle).where(Vehicle.id == vehicle_id)
    if owner_id is not None:
        query = query.where(Vehicle.owner_id == owner_id)
    if for_update:
        # Serialize ownership checks with edits, deletions and admin transfers.
        reserve_sqlite_writer(db.connection())
        query = query.with_for_update()
    vehicle = db.scalar(query)
    if vehicle is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Vehicle not found")
    return vehicle


def _save_vehicle(db: Session, vehicle: Vehicle) -> Vehicle:
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Vehicle registration conflicts with an existing record"
        ) from None
    db.refresh(vehicle)
    return vehicle


def create_vehicle(db: Session, owner_id: int, data: VehicleCreate) -> Vehicle:
    vehicle = Vehicle(
        owner_id=owner_id,
        normalized_plate=normalize_egyptian_plate(data.plate_number),
        **data.model_dump(include=set(VehicleCreate.model_fields)),
    )
    db.add(vehicle)
    return _save_vehicle(db, vehicle)


def update_vehicle(db: Session, vehicle: Vehicle, data: VehicleUpdate) -> Vehicle:
    updates = data.model_dump(exclude_unset=True, include=set(VehicleUpdate.model_fields))
    if "plate_number" in updates:
        vehicle.normalized_plate = normalize_egyptian_plate(updates["plate_number"])
    for name, value in updates.items():
        setattr(vehicle, name, value)
    return _save_vehicle(db, vehicle)


def delete_vehicle(db: Session, vehicle: Vehicle) -> None:
    db.delete(vehicle)
    db.commit()
