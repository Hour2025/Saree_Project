from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai import recognition_service as ai
from app.core.config import settings
from app.database.connection import reserve_sqlite_writer
from app.models import ManualReview, RecognitionRecord, TollLocation, User, Vehicle
from app.services.payment_service import charge_passage
from app.utils.plate_normalizer import normalize_egyptian_plate


def match_plate(db: Session, record: RecognitionRecord, plate: str, actor: User) -> None:
    record.normalized_ocr_text = normalize_egyptian_plate(plate)
    vehicle = db.scalar(select(Vehicle).where(
        Vehicle.normalized_plate == record.normalized_ocr_text
    ).with_for_update())
    if vehicle is None:
        record.status = "UNKNOWN_VEHICLE"
        record.gate_decision = "CLOSED"
        return
    if actor.role != "admin" and vehicle.owner_id != actor.id:
        raise HTTPException(403, "This vehicle belongs to another driver")
    charge_passage(db, record, vehicle)


def create_recognition(
    db: Session, actor: User, toll_location_id: int, image_path: str,
    simulated_plate: str | None, simulated_confidence: float | None,
) -> RecognitionRecord:
    # Run image analysis before taking the payment write lock.
    result = ai.analyze_vehicle_image(
        settings.STORAGE_DIR / image_path,
        simulated_plate=simulated_plate, simulated_confidence=simulated_confidence,
    )
    try:
        reserve_sqlite_writer(db.connection())
        toll = db.get(TollLocation, toll_location_id)
        if toll is None or not toll.is_active:
            raise HTTPException(404, "Active toll location not found")
        record = RecognitionRecord(
            user_id=actor.id, toll_location_id=toll_location_id,
            original_image_path=result.original_image_path, cropped_plate_path=result.cropped_plate_path,
            result_image_path=result.result_image_path, raw_ocr_text=result.plate_text,
            normalized_ocr_text=result.normalized_text, confidence_score=result.confidence,
            processing_time_ms=result.processing_time_ms,
            status="PENDING_REVIEW", gate_decision="PENDING_REVIEW",
        )
        db.add(record)
        if result.requires_review:
            record.manual_review = ManualReview(original_ai_text=result.plate_text, decision="PENDING")
        else:
            match_plate(db, record, result.plate_text, actor)
        db.commit()
    except Exception:
        db.rollback()
        for generated_path in (result.cropped_plate_path, result.result_image_path):
            if generated_path:
                (settings.STORAGE_DIR / generated_path).unlink(missing_ok=True)
        raise
    return record


def visible_recognitions(user: User):
    query = select(RecognitionRecord)
    if user.role != "admin":
        query = query.where(RecognitionRecord.user_id == user.id)
    return query
