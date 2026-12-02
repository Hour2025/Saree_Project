import json

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.connection import reserve_sqlite_writer
from app.models import AuditLog, ManualReview, User
from app.models.common import utc_now
from app.services.recognition_service import match_plate
from app.utils.plate_normalizer import normalize_egyptian_plate


def resolve_review(
    db: Session, review_id: int, reviewer_id: int, corrected_plate: str | None,
    notes: str | None, *, approve: bool,
) -> ManualReview:
    try:
        reserve_sqlite_writer(db.connection())
        review = db.scalar(select(ManualReview).where(ManualReview.id == review_id).with_for_update())
        if review is None:
            raise HTTPException(404, "Review not found")
        if review.decision != "PENDING":
            raise HTTPException(409, "Review has already been decided")
        reviewer = db.get(User, reviewer_id)
        if reviewer is None or not reviewer.is_active or reviewer.role != "admin":
            raise HTTPException(403, "An active administrator is required")
        record = review.recognition
        if approve:
            if not corrected_plate or not normalize_egyptian_plate(corrected_plate):
                raise HTTPException(422, "A corrected plate is required")
            match_plate(db, record, corrected_plate, reviewer)
            review.corrected_plate = corrected_plate
            review.decision = "APPROVED"
        else:
            record.status = "FAILED"
            record.gate_decision = "CLOSED"
            review.decision = "REJECTED"
        review.notes = notes
        review.reviewer_id = reviewer_id
        review.reviewed_at = utc_now()
        db.add(AuditLog(
            actor_id=reviewer_id, action=f"REVIEW_{review.decision}",
            target_type="manual_review", target_id=review.id,
            details=json.dumps({"recognition_id": record.id, "status": record.status,
                                "gate_decision": record.gate_decision}, ensure_ascii=False),
        ))
        db.commit()
    except Exception:
        db.rollback()
        raise
    return review
