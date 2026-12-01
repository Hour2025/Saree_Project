from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.connection import Base
from .common import CreatedAtMixin, vehicle_type_choices

if TYPE_CHECKING:
    from .user import User


class Vehicle(CreatedAtMixin, Base):
    __tablename__ = "vehicles"

    id: Mapped[int] = mapped_column(primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    plate_number: Mapped[str] = mapped_column(String(64))
    normalized_plate: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    vehicle_type: Mapped[str] = mapped_column(vehicle_type_choices)
    color: Mapped[str] = mapped_column(String(64))
    model: Mapped[str] = mapped_column(String(120))

    owner: Mapped[User] = relationship(back_populates="vehicles")
