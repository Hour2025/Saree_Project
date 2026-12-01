from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.connection import Base
from .common import CreatedAtMixin, choices

if TYPE_CHECKING:
    from .manual_review import ManualReview
    from .toll_location import TollLocation
    from .user import User
    from .vehicle import Vehicle


class RecognitionRecord(CreatedAtMixin, Base):
    __tablename__ = "recognition_records"
    __table_args__ = (
        CheckConstraint("confidence_score BETWEEN 0 AND 1", name="valid_confidence_score"),
        CheckConstraint("processing_time_ms >= 0", name="nonnegative_processing_time"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), index=True
    )
    toll_location_id: Mapped[int] = mapped_column(ForeignKey("toll_locations.id"), index=True)
    vehicle_id: Mapped[int | None] = mapped_column(
        ForeignKey("vehicles.id", ondelete="SET NULL"), index=True
    )
    original_image_path: Mapped[str] = mapped_column(Text)
    cropped_plate_path: Mapped[str | None] = mapped_column(Text)
    result_image_path: Mapped[str | None] = mapped_column(Text)
    raw_ocr_text: Mapped[str | None] = mapped_column(Text)
    normalized_ocr_text: Mapped[str | None] = mapped_column(String(64), index=True)
    confidence_score: Mapped[float] = mapped_column(default=0.0, server_default="0")
    processing_time_ms: Mapped[float] = mapped_column(default=0.0, server_default="0")
    status: Mapped[str] = mapped_column(
        choices(
            "recognition_status", "AUTO_MATCHED", "PENDING_REVIEW", "UNKNOWN_VEHICLE",
            "DUPLICATE_BLOCKED", "FAILED",
        )
    )
    gate_decision: Mapped[str] = mapped_column(
        choices("gate_decision", "OPEN", "CLOSED", "PENDING_REVIEW")
    )

    user: Mapped[User | None] = relationship()
    toll_location: Mapped[TollLocation] = relationship()
    vehicle: Mapped[Vehicle | None] = relationship()
    manual_review: Mapped[ManualReview | None] = relationship(
        back_populates="recognition", cascade="all, delete-orphan", passive_deletes=True
    )
