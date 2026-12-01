from __future__ import annotations

from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, ForeignKey, Numeric, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.connection import Base
from .common import vehicle_type_choices

if TYPE_CHECKING:
    from .toll_location import TollLocation


class TollFee(Base):
    __tablename__ = "toll_fees"
    __table_args__ = (
        UniqueConstraint(
            "toll_location_id", "vehicle_type", name="uq_toll_fee_location_vehicle_type"
        ),
        CheckConstraint("amount >= 0", name="nonnegative_toll_fee"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    toll_location_id: Mapped[int] = mapped_column(
        ForeignKey("toll_locations.id", ondelete="CASCADE")
    )
    vehicle_type: Mapped[str] = mapped_column(vehicle_type_choices)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2))

    toll_location: Mapped[TollLocation] = relationship(back_populates="toll_fees")
