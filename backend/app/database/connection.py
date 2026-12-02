import sqlite3
import time
from collections.abc import Iterator
from contextlib import closing

from sqlalchemy import create_engine, event
from sqlalchemy.engine import Connection, Engine, make_url
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings


class Base(DeclarativeBase):
    pass


_SQLITE_TIMEOUT_SECONDS = 30


def reserve_sqlite_writer(connection: Connection) -> None:
    """Reserve SQLite's single writer before checking state used for a write."""
    if connection.dialect.name == "sqlite" and not connection.connection.driver_connection.in_transaction:
        connection.exec_driver_sql("BEGIN IMMEDIATE")


def _enable_wal(cursor: sqlite3.Cursor) -> None:
    # Concurrent first connections can race for the exclusive lock to change modes.
    deadline = time.monotonic() + _SQLITE_TIMEOUT_SECONDS
    while True:
        try:
            cursor.execute("PRAGMA journal_mode=WAL").fetchone()
            return
        except sqlite3.OperationalError as exc:
            if exc.sqlite_errorcode & 0xFF not in (sqlite3.SQLITE_BUSY, sqlite3.SQLITE_LOCKED):
                raise
            if time.monotonic() >= deadline:
                raise
            time.sleep(0.05)


def create_db_engine(url: str) -> Engine:
    if make_url(url).get_backend_name() != "sqlite":
        return create_engine(url)

    engine = create_engine(
        url, connect_args={"check_same_thread": False, "timeout": _SQLITE_TIMEOUT_SECONDS}
    )

    @event.listens_for(engine, "connect")
    def configure_sqlite(connection, _connection_record):
        # SQLite ignores foreign_keys changes inside a transaction.
        isolation_level = connection.isolation_level
        connection.isolation_level = None
        try:
            with closing(connection.cursor()) as cursor:
                _enable_wal(cursor)
                cursor.execute("PRAGMA foreign_keys=ON")
        finally:
            connection.isolation_level = isolation_level

    return engine


engine = create_db_engine(settings.DATABASE_URL)
SessionLocal = sessionmaker(bind=engine)


def get_db() -> Iterator[Session]:
    with SessionLocal() as db:
        yield db
