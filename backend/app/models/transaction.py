from __future__ import annotations

from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Numeric, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.connection import Base
from .common import CreatedAtMixin, choices

if TYPE_CHECKING:
    from .recognition_record import RecognitionRecord
    from .toll_location import TollLocation
    from .vehicle import Vehicle
    from .wallet import Wallet


class Transaction(CreatedAtMixin, Base):
    __tablename__ = "transactions"

    id: Mapped[int] = mapped_column(primary_key=True)
    wallet_id: Mapped[int] = mapped_column(ForeignKey("wallets.id"), index=True)
    vehicle_id: Mapped[int | None] = mapped_column(
        ForeignKey("vehicles.id", ondelete="SET NULL"), index=True
    )
    toll_location_id: Mapped[int | None] = mapped_column(
        ForeignKey("toll_locations.id", ondelete="SET NULL"), index=True
    )
    recognition_id: Mapped[int | None] = mapped_column(
        ForeignKey("recognition_records.id", ondelete="SET NULL"), index=True
    )
    transaction_type: Mapped[str] = mapped_column(
        choices("transaction_type", "TOLL_PAYMENT", "TOP_UP")
    )
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    status: Mapped[str] = mapped_column(
        choices("transaction_status", "SUCCESS", "FAILED", "PENDING")
    )
    failure_reason: Mapped[str | None] = mapped_column(Text)

    wallet: Mapped[Wallet] = relationship(back_populates="transactions")
    vehicle: Mapped[Vehicle | None] = relationship()
    toll_location: Mapped[TollLocation | None] = relationship()
    recognition: Mapped[RecognitionRecord | None] = relationship()
