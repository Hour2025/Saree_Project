from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import Boolean, String, true
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.connection import Base
from .common import CreatedAtMixin

if TYPE_CHECKING:
    from .toll_fee import TollFee


class TollLocation(CreatedAtMixin, Base):
    __tablename__ = "toll_locations"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200), unique=True)
    highway: Mapped[str] = mapped_column(String(200))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, server_default=true())

    toll_fees: Mapped[list[TollFee]] = relationship(
        back_populates="toll_location", cascade="all, delete-orphan", passive_deletes=True
    )
