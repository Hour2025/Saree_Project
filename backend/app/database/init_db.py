from sqlalchemy import Engine
from sqlalchemy.orm import Session

from app.database.connection import Base, engine
from app.database.seed import reserve_sqlite_writer, seed_db


def init_db(bind: Engine | None = None) -> None:
    """Create the schema and seed its reference data before accepting requests."""
    with Session(engine if bind is None else bind) as db:
        connection = db.connection()
        reserve_sqlite_writer(connection)
        Base.metadata.create_all(bind=connection)
        seed_db(db)
