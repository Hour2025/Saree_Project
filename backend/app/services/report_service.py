from datetime import datetime, time, timedelta, timezone
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import ManualReview, RecognitionRecord, TollLocation, Transaction, User, Vehicle
from app.models.common import vehicle_type_choices
from app.schemas.admin import (
    ConfidenceStats,
    DailyRevenue,
    DashboardRead,
    GateTraffic,
    ReportRead,
    VehicleTraffic,
)


COLLECTED_TOLLS = (Transaction.transaction_type == "TOLL_PAYMENT", Transaction.status == "SUCCESS")


def total_revenue(db: Session) -> Decimal:
    return db.scalar(select(func.sum(Transaction.amount)).where(*COLLECTED_TOLLS)) or Decimal("0.00")


def dashboard(db: Session) -> DashboardRead:
    today = datetime.now(timezone.utc).date()
    first_day = today - timedelta(days=6)
    start = datetime.combine(first_day, time.min, timezone.utc)
    end = datetime.combine(today, time.max, timezone.utc)
    day = func.date(Transaction.created_at)
    daily_totals = (
        select(day, func.sum(Transaction.amount))
        .where(*COLLECTED_TOLLS, Transaction.created_at.between(start, end))
        .group_by(day)
    )
    revenues = dict(db.execute(daily_totals).all())
    dates = [first_day + timedelta(days=offset) for offset in range(7)]

    passages = dict.fromkeys(vehicle_type_choices.enums, 0)
    vehicle_counts = (
        select(Vehicle.vehicle_type, func.count(RecognitionRecord.id))
        .select_from(RecognitionRecord)
        .outerjoin(Vehicle, RecognitionRecord.vehicle_id == Vehicle.id)
        .where(RecognitionRecord.gate_decision == "OPEN")
        .group_by(Vehicle.vehicle_type)
    )
    for vehicle_type, count in db.execute(vehicle_counts):
        passages[vehicle_type or "unknown"] = count
    pending = select(func.count(ManualReview.id)).where(ManualReview.decision == "PENDING")
    return DashboardRead(
        total_users=db.scalar(select(func.count(User.id))),
        total_vehicles=db.scalar(select(func.count(Vehicle.id))),
        total_transactions=db.scalar(select(func.count(Transaction.id))),
        pending_reviews=db.scalar(pending),
        total_revenue=total_revenue(db),
        daily_revenue=[
            DailyRevenue(day=day, revenue=revenues.get(day.isoformat(), Decimal("0.00")))
            for day in dates
        ],
        traffic_by_vehicle_type=[
            VehicleTraffic(vehicle_type=vehicle_type, passages=count)
            for vehicle_type, count in passages.items()
        ],
    )


def reports(db: Session) -> ReportRead:
    gate_counts = db.execute(
        select(
            TollLocation.id,
            TollLocation.name,
            func.count(RecognitionRecord.id),
            func.count(RecognitionRecord.id).filter(RecognitionRecord.gate_decision == "OPEN"),
        )
        .outerjoin(RecognitionRecord, RecognitionRecord.toll_location_id == TollLocation.id)
        .group_by(TollLocation.id, TollLocation.name)
        .order_by(TollLocation.id)
    )
    traffic = [
        GateTraffic(toll_location_id=gate_id, name=name, recognitions=total, passages=opened)
        for gate_id, name, total, opened in gate_counts
    ]
    payment_counts = dict.fromkeys(("SUCCESS", "FAILED", "PENDING"), 0)
    attempts_by_status = (
        select(Transaction.status, func.count(Transaction.id))
        .where(Transaction.transaction_type == "TOLL_PAYMENT")
        .group_by(Transaction.status)
    )
    payment_counts.update(db.execute(attempts_by_status).all())
    threshold = settings.CONFIDENCE_THRESHOLD
    confidence_stats = select(
        func.avg(RecognitionRecord.confidence_score),
        func.count().filter(RecognitionRecord.confidence_score < threshold),
        func.count().filter(RecognitionRecord.confidence_score >= threshold),
    )
    average, low, high = db.execute(confidence_stats).one()
    return ReportRead(
        total_revenue=total_revenue(db),
        total_recognitions=low + high,
        traffic_by_gate=traffic,
        payment_breakdown=payment_counts,
        ai_confidence=ConfidenceStats(
            average=average,
            threshold=threshold,
            below_threshold=low,
            at_or_above_threshold=high,
        ),
    )
