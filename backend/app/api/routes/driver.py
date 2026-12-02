from fastapi import APIRouter, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.api.dependencies import CurrentUser, Db, Driver, RecordId
from app.models import Notification, TollLocation, Transaction, Vehicle, Wallet
from app.schemas.driver import (
    NotificationRead,
    TollRead,
    TopUpRequest,
    TransactionRead,
    VehicleCreate,
    VehicleRead,
    VehicleUpdate,
    WalletRead,
)
from app.services import payment_service, vehicle_service


router = APIRouter()


@router.get("/vehicles", response_model=list[VehicleRead], tags=["Vehicles"])
def list_vehicles(user: Driver, db: Db):
    return db.scalars(select(Vehicle).where(Vehicle.owner_id == user.id).order_by(Vehicle.id)).all()


@router.post("/vehicles", response_model=VehicleRead, status_code=201, tags=["Vehicles"])
def register_vehicle(data: VehicleCreate, user: Driver, db: Db):
    return vehicle_service.create_vehicle(db, user.id, data)


@router.get("/vehicles/{vehicle_id}", response_model=VehicleRead, tags=["Vehicles"])
def get_vehicle(vehicle_id: RecordId, user: Driver, db: Db):
    return vehicle_service.get_vehicle(db, vehicle_id, owner_id=user.id)


@router.put("/vehicles/{vehicle_id}", response_model=VehicleRead, tags=["Vehicles"])
def edit_vehicle(vehicle_id: RecordId, data: VehicleUpdate, user: Driver, db: Db):
    vehicle = vehicle_service.get_vehicle(db, vehicle_id, owner_id=user.id, for_update=True)
    return vehicle_service.update_vehicle(db, vehicle, data)


@router.delete("/vehicles/{vehicle_id}", status_code=204, tags=["Vehicles"])
def remove_vehicle(vehicle_id: RecordId, user: Driver, db: Db):
    vehicle = vehicle_service.get_vehicle(db, vehicle_id, owner_id=user.id, for_update=True)
    vehicle_service.delete_vehicle(db, vehicle)
    return Response(status_code=204)


@router.get("/wallet", response_model=WalletRead, tags=["Wallet"])
def get_wallet(user: Driver, db: Db):
    wallet = db.scalar(select(Wallet).where(Wallet.user_id == user.id))
    if wallet is None:
        raise HTTPException(404, "Wallet not found")
    return wallet


@router.post("/wallet/top-up", response_model=WalletRead, tags=["Wallet"])
def top_up_wallet(data: TopUpRequest, user: Driver, db: Db):
    return payment_service.top_up(db, user.id, data.amount)


def _owned_transactions(user_id: int):
    return select(Transaction).join(Transaction.wallet).where(Wallet.user_id == user_id)


@router.get("/wallet/transactions", response_model=list[TransactionRead], tags=["Wallet"])
@router.get("/transactions", response_model=list[TransactionRead], tags=["Transactions"])
def list_transactions(user: Driver, db: Db):
    return db.scalars(_owned_transactions(user.id).order_by(Transaction.id.desc())).all()


@router.get("/transactions/{transaction_id}", response_model=TransactionRead, tags=["Transactions"])
def get_transaction(transaction_id: RecordId, user: Driver, db: Db):
    transaction = db.scalar(_owned_transactions(user.id).where(Transaction.id == transaction_id))
    if transaction is None:
        raise HTTPException(404, "Transaction not found")
    return transaction


@router.get("/notifications", response_model=list[NotificationRead], tags=["Notifications"])
def list_notifications(user: CurrentUser, db: Db):
    query = select(Notification).where(Notification.user_id == user.id).order_by(Notification.id.desc())
    return db.scalars(query).all()


@router.patch("/notifications/{notification_id}/read", response_model=NotificationRead, tags=["Notifications"])
def mark_notification_read(notification_id: RecordId, user: CurrentUser, db: Db):
    notification = db.scalar(
        select(Notification).where(Notification.id == notification_id, Notification.user_id == user.id)
    )
    if notification is None:
        raise HTTPException(404, "Notification not found")
    notification.is_read = True
    db.commit()
    db.refresh(notification)
    return notification


@router.get("/tolls", response_model=list[TollRead], tags=["Tolls"])
def list_tolls(db: Db):
    query = (
        select(TollLocation)
        .where(TollLocation.is_active.is_(True))
        .options(selectinload(TollLocation.toll_fees))
        .order_by(TollLocation.id)
    )
    return db.scalars(query).all()
