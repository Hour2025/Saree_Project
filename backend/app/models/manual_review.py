from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DDL, ForeignKey, String, Text, event
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.connection import Base
from .common import CreatedAtMixin, UTCDateTime, choices

if TYPE_CHECKING:
    from .recognition_record import RecognitionRecord
    from .user import User


class ManualReview(CreatedAtMixin, Base):
    __tablename__ = "manual_reviews"

    id: Mapped[int] = mapped_column(primary_key=True)
    recognition_id: Mapped[int] = mapped_column(
        ForeignKey("recognition_records.id", ondelete="CASCADE"), unique=True
    )
    original_ai_text: Mapped[str] = mapped_column(Text)
    corrected_plate: Mapped[str | None] = mapped_column(String(64))
    reviewer_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), index=True
    )
    decision: Mapped[str] = mapped_column(
        choices("review_decision", "PENDING", "APPROVED", "REJECTED"),
        default="PENDING",
        server_default="PENDING",
    )
    notes: Mapped[str | None] = mapped_column(Text)
    reviewed_at: Mapped[datetime | None] = mapped_column(UTCDateTime())

    recognition: Mapped[RecognitionRecord] = relationship(back_populates="manual_review")
    reviewer: Mapped[User | None] = relationship()


event.listen(
    ManualReview.__table__,
    "after_create",
    DDL("""
        CREATE TRIGGER manual_reviews_keep_original_ai_text
        BEFORE UPDATE OF original_ai_text ON manual_reviews
        WHEN NEW.original_ai_text IS NOT OLD.original_ai_text
        BEGIN
            SELECT RAISE(ABORT, 'original_ai_text is immutable');
        END
    """).execute_if(dialect="sqlite"),
)
