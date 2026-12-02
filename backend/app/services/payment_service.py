from datetime import timedelta
from decimal import Decimal

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database.connection import reserve_sqlite_writer
from app.models import Notification, RecognitionRecord, TollFee, Transaction, Vehicle, Wallet
from app.models.common import utc_now


MAX_BALANCE = Decimal("9999999999.99")
INSUFFICIENT_FUNDS = "رصيد المحفظة غير كافٍ"


def _lock_wallet(db: Session, user_id: int) -> Wallet:
    wallet = db.scalar(
        select(Wallet).where(Wallet.user_id == user_id).with_for_update()
        .execution_options(populate_existing=True)
    )
    if wallet is None:
        raise HTTPException(409, "Wallet unavailable")
    return wallet


def top_up(db: Session, user_id: int, amount: Decimal) -> Wallet:
    if (not amount.is_finite() or not 0 < amount <= MAX_BALANCE
            or amount != amount.quantize(Decimal("0.01"))):
        raise HTTPException(422, "Amount must be a positive currency amount")
    try:
        reserve_sqlite_writer(db.connection())
        wallet = _lock_wallet(db, user_id)
        if wallet.balance + amount > MAX_BALANCE:
            raise HTTPException(422, "Amount exceeds wallet capacity")
        wallet.balance += amount
        db.add(Transaction(wallet_id=wallet.id, transaction_type="TOP_UP",
                           amount=amount, status="SUCCESS"))
        db.commit()
    except Exception:
        db.rollback()
        raise
    return wallet


def charge_passage(db: Session, record: RecognitionRecord, vehicle: Vehicle) -> None:
    """Join the caller's write transaction so the decision and ledger commit together."""
    wallet = _lock_wallet(db, vehicle.owner_id)
    record.user_id = vehicle.owner_id
    record.vehicle_id = vehicle.id
    record.gate_decision = "CLOSED"

    recent = select(Transaction.id).where(
        Transaction.vehicle_id == vehicle.id,
        Transaction.toll_location_id == record.toll_location_id,
        Transaction.transaction_type == "TOLL_PAYMENT",
        Transaction.status == "SUCCESS",
        Transaction.created_at >= utc_now() - timedelta(minutes=settings.DUPLICATE_COOLDOWN_MINUTES),
    ).limit(1)
    if db.scalar(recent) is not None:
        record.status = "DUPLICATE_BLOCKED"
        return

    fee = db.scalar(select(TollFee.amount).where(
        TollFee.toll_location_id == record.toll_location_id,
        TollFee.vehicle_type == vehicle.vehicle_type,
    ))
    if fee is None:
        raise HTTPException(409, "No fee configured for this vehicle type")

    payment = Transaction(wallet_id=wallet.id, vehicle_id=vehicle.id,
                          toll_location_id=record.toll_location_id, recognition=record,
                          transaction_type="TOLL_PAYMENT", amount=fee)
    if wallet.balance < fee:
        record.status = "FAILED"
        payment.status = "FAILED"
        payment.failure_reason = INSUFFICIENT_FUNDS
        message = INSUFFICIENT_FUNDS
    else:
        wallet.balance -= fee
        payment.status = "SUCCESS"
        record.status = "AUTO_MATCHED"
        record.gate_decision = "OPEN"
        message = f"تم خصم رسوم عبور بقيمة {fee:.2f} جنيه."
    db.add_all([payment, Notification(user_id=vehicle.owner_id, title="رسوم العبور", message=message)])
