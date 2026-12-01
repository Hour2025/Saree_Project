from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal
from threading import Barrier

import bcrypt
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, inspect, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import main
from app.database.connection import Base, create_db_engine, get_db
from app.database.init_db import init_db
from app.database.seed import seed_db
from app.models import ManualReview, RecognitionRecord, TollFee, TollLocation, User, Vehicle, Wallet
from app.utils.plate_normalizer import normalize_egyptian_plate


@pytest.fixture
def engine(tmp_path):
    engine = create_db_engine(f"sqlite:///{(tmp_path / 'test.db').as_posix()}")
    try:
        yield engine
    finally:
        engine.dispose()


@pytest.fixture
def seeded_db(engine):
    init_db(bind=engine)
    with Session(engine) as db:
        yield db


@pytest.fixture
def client(engine, monkeypatch):
    def test_session():
        with Session(engine) as db:
            yield db

    monkeypatch.setattr(main, "init_db", lambda: init_db(bind=engine))
    monkeypatch.setitem(main.app.dependency_overrides, get_db, test_session)
    with TestClient(main.app) as client:
        yield client


def test_sqlite_pragmas_on_each_connection(engine):
    with engine.connect() as first, engine.connect() as second:
        for connection in (first, second):
            assert connection.exec_driver_sql("PRAGMA journal_mode").scalar_one() == "wal"
            assert connection.exec_driver_sql("PRAGMA foreign_keys").scalar_one() == 1


def test_all_ten_tables_exist(engine):
    init_db(bind=engine)
    assert set(inspect(engine).get_table_names()) == {
        "users", "wallets", "vehicles", "toll_locations", "toll_fees",
        "recognition_records", "manual_reviews", "transactions", "notifications", "audit_logs",
    }


def test_seed_is_idempotent(engine):
    Base.metadata.create_all(engine)
    expected_counts = {User: 2, Wallet: 1, Vehicle: 2, TollLocation: 4, TollFee: 16}
    with Session(engine) as db:
        seed_db(db)
        for model, count in expected_counts.items():
            assert db.scalar(select(func.count()).select_from(model)) == count
        first_users = db.execute(select(User.id, User.hashed_password).order_by(User.id)).all()
        wallet = db.scalars(select(Wallet)).one()
        assert wallet.balance == 250
        wallet.balance = Decimal("183.50")
        db.commit()

        seed_db(db)
        for model, count in expected_counts.items():
            assert db.scalar(select(func.count()).select_from(model)) == count
        assert db.execute(select(User.id, User.hashed_password).order_by(User.id)).all() == first_users
        assert db.scalars(select(Wallet)).one().balance == Decimal("183.50")


def test_simultaneous_startups_share_one_seed(engine):
    started = Barrier(4)

    def start_worker():
        worker_engine = create_db_engine(str(engine.url))
        try:
            started.wait(timeout=10)
            init_db(bind=worker_engine)
        finally:
            worker_engine.dispose()

    with ThreadPoolExecutor(max_workers=4) as workers:
        jobs = [workers.submit(start_worker) for _ in range(4)]
        for job in jobs:
            job.result()

    with Session(engine) as db:
        assert db.scalar(select(func.count()).select_from(User)) == 2
        assert db.scalar(select(func.count()).select_from(TollFee)) == 16


def test_seed_restores_a_missing_fee(seeded_db):
    db = seeded_db
    fee = db.scalars(select(TollFee).where(TollFee.vehicle_type == "microbus")).first()
    location_id = fee.toll_location_id
    db.delete(fee)
    db.commit()

    seed_db(db)
    amount = db.scalar(select(TollFee.amount).where(
        TollFee.toll_location_id == location_id, TollFee.vehicle_type == "microbus",
    ))
    assert amount == 30
    assert db.scalar(select(func.count()).select_from(TollFee)) == 16


def test_seeded_accounts_have_valid_bcrypt_hashes(seeded_db):
    for role, email, password in (
        ("admin", "admin@saree.eg", "Admin@1234"),
        ("driver", "driver@saree.eg", "Driver@1234"),
    ):
        user = seeded_db.scalars(select(User).where(User.email == email)).one()
        assert user.role == role
        assert user.hashed_password != password
        assert bcrypt.checkpw(password.encode(), user.hashed_password.encode())
        assert not bcrypt.checkpw(b"incorrect", user.hashed_password.encode())


def test_plate_normalization():
    assert normalize_egyptian_plate("أ ب ج ١٢٣٤") == normalize_egyptian_plate("ابج 1234") == "ابج1234"
    assert normalize_egyptian_plate("آ/إ.أ، ة_ى-ؤ:ئ ٠١٢٣٤٥٦٧٨٩") == "اااهيوي0123456789"


def test_duplicate_normalized_plate_is_rejected(seeded_db):
    db = seeded_db
    driver_id = db.scalar(select(User.id).where(User.email == "driver@saree.eg"))
    duplicate = Vehicle(
        owner_id=driver_id,
        plate_number="ابج 1234",
        normalized_plate=normalize_egyptian_plate("ابج 1234"),
        vehicle_type="sedan",
        color="أبيض",
        model="موديل تجريبي",
    )
    db.add(duplicate)
    with pytest.raises(IntegrityError, match=r"vehicles\.normalized_plate"):
        db.commit()
    db.rollback()
    assert db.scalar(select(func.count()).select_from(Vehicle)) == 2


def test_driver_wallet_and_vehicle_relationships(seeded_db):
    driver = seeded_db.scalars(select(User).where(User.email == "driver@saree.eg")).one()
    assert driver.phone == "01012345678"
    assert driver.wallet.balance == 250
    assert driver.wallet.user is driver
    assert {v.plate_number: v.vehicle_type for v in driver.vehicles} == {
        "أ ب ج ١٢٣٤": "sedan", "س ص ع ٥٦٧٨": "microbus",
    }
    for vehicle in driver.vehicles:
        assert vehicle.owner is driver
        assert vehicle.normalized_plate == normalize_egyptian_plate(vehicle.plate_number)


def test_every_toll_location_has_its_fees(seeded_db):
    locations = seeded_db.scalars(select(TollLocation)).all()
    assert {location.name: location.highway for location in locations} == {
        "بوابة مصر - إسكندرية الصحراوي": "طريق مصر إسكندرية الصحراوي",
        "بوابة طريق السويس": "طريق القاهرة السويس",
        "بوابة العين السخنة": "طريق القطامية العين السخنة",
        "بوابة الدائري الإقليمي": "الطريق الدائري الإقليمي",
    }
    for location in locations:
        assert {fee.vehicle_type: fee.amount for fee in location.toll_fees} == {
            "sedan": 20, "microbus": 30, "light_truck": 40, "heavy_truck": 75,
        }
        assert all(fee.toll_location is location for fee in location.toll_fees)


def test_manual_review_preserves_original_ai_text(seeded_db):
    db = seeded_db
    original = "أ ب ج ١٢٣"
    recognition = RecognitionRecord(
        toll_location_id=db.scalars(select(TollLocation.id)).first(),
        original_image_path="vehicle_images/test.jpg",
        raw_ocr_text=original,
        status="PENDING_REVIEW",
        gate_decision="PENDING_REVIEW",
    )
    recognition.manual_review = ManualReview(original_ai_text=original)
    db.add(recognition)
    db.flush()
    recognition_id = recognition.id
    db.commit()
    db.expunge_all()

    recognition = db.get(RecognitionRecord, recognition_id)
    review = recognition.manual_review
    assert review.recognition is recognition
    assert review.decision == "PENDING"
    review.corrected_plate = "أ ب ج ١٢٣٤"
    review.decision = "APPROVED"
    db.commit()
    assert review.corrected_plate == "أ ب ج ١٢٣٤"
    assert review.original_ai_text == original

    with pytest.raises(IntegrityError):
        db.execute(update(ManualReview).where(ManualReview.id == review.id).values(original_ai_text="تعديل"))
    db.rollback()
    assert review.original_ai_text == original


def test_api_health_and_root(client, engine):
    assert "users" in inspect(engine).get_table_names()
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"
    assert response.json()["database"] == "healthy"
    assert response.json()["service"] == "saree-backend"
    root = client.get("/")
    assert root.status_code == 200
    assert root.json()["docs_url"] == "/docs"


def test_api_health_reports_unavailable_database(client, tmp_path, monkeypatch):
    path = tmp_path / "missing_directory" / "database.db"
    unavailable_engine = create_db_engine(f"sqlite:///{path.as_posix()}")

    def unavailable_session():
        with Session(unavailable_engine) as db:
            yield db

    monkeypatch.setitem(main.app.dependency_overrides, get_db, unavailable_session)
    try:
        assert client.get("/api/health").status_code == 503
    finally:
        unavailable_engine.dispose()
