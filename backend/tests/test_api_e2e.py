from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from decimal import Decimal
from io import BytesIO
from threading import Barrier

import jwt
import pytest
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import event, select
from sqlalchemy.orm import Session

from app import main
from app.core.config import settings
from app.database.connection import create_db_engine, get_db
from app.database.init_db import init_db
from app.models import ManualReview, Notification, Transaction, User
from app.models.common import utc_now


@pytest.fixture
def engine(tmp_path):
    bind = create_db_engine(f"sqlite:///{(tmp_path / 'api.db').as_posix()}")
    try:
        yield bind
    finally:
        bind.dispose()


@pytest.fixture
def client(engine, tmp_path, monkeypatch):
    def session():
        with Session(engine) as db:
            yield db

    monkeypatch.setattr(settings, "APP_ENV", "test")
    monkeypatch.setattr(settings, "STORAGE_DIR", tmp_path / "storage")
    monkeypatch.setattr(main, "init_db", lambda: init_db(bind=engine))
    monkeypatch.setitem(main.app.dependency_overrides, get_db, session)
    with TestClient(main.app) as http:
        yield http


def login(client, email, password):
    r = client.post("/api/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def register(client):
    account = {"full_name": "سائق جديد", "email": "new@saree.eg", "password": "Example@123"}
    r = client.post("/api/auth/register", json=account)
    assert r.status_code == 201, r.text
    assert r.json()["role"] == "driver" and "hashed_password" not in r.json()
    return login(client, account["email"], account["password"])


@pytest.fixture
def driver(client):
    return login(client, "driver@saree.eg", "Driver@1234")


@pytest.fixture
def admin(client):
    return login(client, "admin@saree.eg", "Admin@1234")


def get(client, url, headers):
    response = client.get("/api/" + url, headers=headers)
    assert response.status_code == 200, response.text
    return response.json()


def balance(client, headers):
    return Decimal(str(get(client, "wallet", headers)["balance"]))


def car(plate="ط ك ل ١٩", kind="light_truck"):
    return {"plate_number": plate, "vehicle_type": kind, "model": "موديل تجريبي", "color": "أزرق"}


def photo(fmt="PNG", size=(7, 5), **save_options):
    buf = BytesIO()
    with Image.new("RGB", size, "silver") as img:
        img.save(buf, fmt, **save_options)
    return buf.getvalue()


def upload(client, headers, *, toll_id, plate="س ص ع ٥٦٧٨", confidence=0.95, content=None):
    data = {"toll_location_id": toll_id}
    if plate is not None:
        data["simulated_plate"] = plate
    if confidence is not None:
        data["simulated_confidence"] = confidence
    return client.post(
        "/api/recognition/upload", headers=headers, data=data,
        files={"file": ("camera.png", photo() if content is None else content, "image/png")},
    )


def scan(client, headers, **kwargs):
    r = upload(client, headers, **kwargs)
    assert r.is_success, r.text
    return r.json()


@pytest.fixture
def gate(client, driver):
    return get(client, "tolls", driver)[0]["id"]


def test_auth_wallet_profile_and_global_logout(client, engine):
    first = register(client)
    second = login(client, "new@saree.eg", "Example@123")
    user = get(client, "auth/me", first)
    with Session(engine) as db:
        stored = db.get(User, user["id"])
        assert stored.hashed_password.startswith("$2")
        assert stored.wallet.balance == 0
        claims = jwt.decode(first["Authorization"].split()[1], settings.SECRET_KEY, algorithms=["HS256"])
        assert (claims["sub"], claims["role"], claims["tv"]) == (str(stored.id), "driver", stored.token_version)
    assert "hashed_password" not in user and balance(client, first) == 0
    assert client.put("/api/users/me", headers=first, json={"full_name": "اسم محدث"}).is_success
    assert get(client, "users/me", second)["full_name"] == "اسم محدث"
    assert client.post("/api/auth/logout", headers=first).is_success
    for old in [first, second]:
        assert client.get("/api/auth/me", headers=old).status_code == 401
    fresh = login(client, "new@saree.eg", "Example@123")
    with Session(engine) as db:
        db.get(User, user["id"]).is_active = False
        db.commit()
    assert client.get("/api/auth/me", headers=fresh).status_code == 401
    assert client.post("/api/auth/login", json={"email": "new@saree.eg", "password": "Example@123"}).status_code == 401


def test_driver_ownership_and_duplicate_egyptian_plate(client, driver):
    other = register(client)
    vehicle_id = get(client, "vehicles", driver)[0]["id"]
    assert client.get("/api/admin/dashboard", headers=driver).status_code == 403
    for method, kwargs in [("get", {}), ("put", {"json": car()}), ("delete", {})]:
        r = getattr(client, method)(f"/api/vehicles/{vehicle_id}", headers=other, **kwargs)
        assert r.status_code in (403, 404)
    for plate in ("أ ب ج ١٢٣٤", "ابج 1234"):
        assert client.post("/api/vehicles", headers=other, json=car(plate)).status_code == 409
    created = client.post("/api/vehicles", headers=other, json=car())
    assert created.status_code == 201
    url = f"/api/vehicles/{created.json()['id']}"
    assert client.put(url, headers=other, json={"plate_number": "ابج1234"}).status_code == 409
    assert client.put(url, headers=other, json={"color": "أبيض"}).json()["color"] == "أبيض"
    assert client.delete(url, headers=other).is_success
    assert client.get(url, headers=other).status_code == 404


def test_threshold_and_type_specific_debit(client, driver, gate):
    fees = get(client, "tolls", driver)[0]["fees"]
    assert {row["vehicle_type"]: Decimal(str(row["amount"])) for row in fees}["microbus"] == 30
    before = balance(client, driver)
    record = scan(client, driver, toll_id=gate, confidence=0.80)
    assert (record["status"], record["gate_decision"]) == ("AUTO_MATCHED", "OPEN")
    assert balance(client, driver) == before - 30
    assert get(client, f"recognition/{record['id']}", driver)["id"] == record["id"]
    assert [r["id"] for r in get(client, "recognition/history", driver)] == [record["id"]]
    [tx] = get(client, "wallet/transactions", driver)
    assert (tx["transaction_type"], tx["status"], Decimal(str(tx["amount"]))) == ("TOLL_PAYMENT", "SUCCESS", 30)
    assert get(client, f"transactions/{tx['id']}", driver)["recognition_id"] == record["id"]
    [notice] = get(client, "notifications", driver)
    assert not notice["is_read"]
    assert client.patch(f"/api/notifications/{notice['id']}/read", headers=driver).json()["is_read"]
    other = register(client)
    assert get(client, "transactions", other) == []
    assert get(client, "recognition/history", other) == []
    assert get(client, "notifications", other) == []
    for path in [f"transactions/{tx['id']}", f"recognition/{record['id']}"]:
        assert client.get("/api/" + path, headers=other).status_code in (403, 404)
    assert client.patch(f"/api/notifications/{notice['id']}/read", headers=other).status_code in (403, 404)
    assert upload(client, other, toll_id=gate).status_code in (403, 404)
    assert balance(client, driver) == before - 30


def test_top_up_and_failed_payment(client, gate):
    driver = register(client)
    assert client.post("/api/vehicles", headers=driver, json=car()).status_code == 201
    for bad_amount in ("0", "-5", "0.001"):
        assert client.post("/api/wallet/top-up", headers=driver, json={"amount": bad_amount}).is_client_error
    r = client.post("/api/wallet/top-up", headers=driver, json={"amount": "39.99"})
    assert r.is_success and balance(client, driver) == Decimal("39.99")
    record = scan(client, driver, toll_id=gate, plate=car()["plate_number"])
    assert record["gate_decision"] == "CLOSED"
    assert balance(client, driver) == Decimal("39.99")
    txs = {tx["transaction_type"]: tx for tx in get(client, "transactions", driver)}
    assert txs["TOP_UP"]["status"] == "SUCCESS"
    failed = txs["TOLL_PAYMENT"]
    assert failed["status"] == "FAILED" and failed["failure_reason"] == "رصيد المحفظة غير كافٍ"
    assert get(client, "notifications", driver)
    assert client.post("/api/wallet/top-up", headers=driver, json={"amount": "0.01"}).is_success
    assert scan(client, driver, toll_id=gate, plate=car()["plate_number"])["gate_decision"] == "OPEN"
    assert balance(client, driver) == 0


def test_unknown_and_low_confidence_do_not_charge(client, driver, gate, engine):
    unknown = scan(client, driver, toll_id=gate, plate="ص ع ل ٩٩")
    assert (unknown["status"], unknown["gate_decision"]) == ("UNKNOWN_VEHICLE", "CLOSED")
    pending = scan(client, driver, toll_id=gate, confidence=0.7999)
    assert (pending["status"], pending["gate_decision"]) == ("PENDING_REVIEW", "PENDING_REVIEW")
    with Session(engine) as db:
        [review] = db.scalars(select(ManualReview)).all()
        assert (review.recognition_id, review.original_ai_text, review.decision) == (
            pending["id"], "س ص ع ٥٦٧٨", "PENDING",
        )
    assert get(client, "transactions", driver) == [] and balance(client, driver) == 250


@pytest.mark.parametrize("decision", ["approve", "reject"])
def test_review_decisions_are_final_and_audited(client, admin, driver, gate, decision):
    pending = scan(client, driver, toll_id=gate, plate="نص أولي", confidence=0.4)
    [review] = get(client, "admin/reviews", admin)
    path = f"/api/admin/reviews/{review['id']}/{decision}"
    data = {"notes": "تم الفحص"}
    if decision == "approve":
        data["corrected_plate"] = "ابج 1234"
    assert client.post(path, headers=driver, json=data).status_code == 403
    resolved = client.post(path, headers=admin, json=data)
    assert resolved.is_success, resolved.text
    [review] = get(client, "admin/reviews", admin)
    assert review["original_ai_text"] == "نص أولي" and review["notes"] == data["notes"]
    assert review["reviewer_id"] == get(client, "auth/me", admin)["id"] and review["reviewed_at"]
    assert review["decision"] == ("APPROVED" if decision == "approve" else "REJECTED")
    if decision == "approve":
        assert review["corrected_plate"] == data["corrected_plate"]
    record = get(client, f"recognition/{pending['id']}", driver)
    assert record["raw_ocr_text"] == "نص أولي"
    assert record["gate_decision"] == ("OPEN" if decision == "approve" else "CLOSED")
    assert client.post(path, headers=admin, json=data).status_code == 409
    assert balance(client, driver) == (230 if decision == "approve" else 250)
    [audit] = get(client, "admin/audit-logs", admin)
    assert (audit["actor_id"], audit["target_id"]) == (review["reviewer_id"], review["id"])


def test_duplicate_window_is_scoped_to_vehicle_gate_and_time(client, driver, gate, engine):
    first = scan(client, driver, toll_id=gate)
    blocked = scan(client, driver, toll_id=gate)
    assert blocked["status"] == "DUPLICATE_BLOCKED"
    assert balance(client, driver) == 220 and len(get(client, "transactions", driver)) == 1
    other_gate = get(client, "tolls", driver)[1]["id"]
    assert scan(client, driver, toll_id=other_gate)["gate_decision"] == "OPEN"
    with Session(engine) as db:
        tx = db.scalars(select(Transaction).where(Transaction.recognition_id == first["id"])).one()
        tx.created_at = utc_now() - timedelta(minutes=settings.DUPLICATE_COOLDOWN_MINUTES + 1)
        db.commit()
    assert scan(client, driver, toll_id=gate)["gate_decision"] == "OPEN"
    assert balance(client, driver) == 160


def test_simultaneous_passages_only_charge_once(client, driver, gate):
    barrier = Barrier(2)

    def passage():
        barrier.wait(timeout=10)
        return scan(client, driver, toll_id=gate)["status"]

    with ThreadPoolExecutor(max_workers=2) as workers:
        results = [workers.submit(passage) for _ in range(2)]
        assert sorted(r.result() for r in results) == ["AUTO_MATCHED", "DUPLICATE_BLOCKED"]
    assert balance(client, driver) == 220 and len(get(client, "transactions", driver)) == 1


def test_payment_rolls_back_when_notification_cannot_be_saved(client, driver, gate):
    def interrupt_write(mapper, connection, target):
        raise RuntimeError("Simulated notification write failure")

    event.listen(Notification, "before_insert", interrupt_write)
    try:
        with pytest.raises(RuntimeError, match="notification write failure"):
            scan(client, driver, toll_id=gate)
    finally:
        event.remove(Notification, "before_insert", interrupt_write)
    assert balance(client, driver) == 250
    for path in ["transactions", "recognition/history", "notifications"]:
        assert get(client, path, driver) == []
    assert not list((settings.STORAGE_DIR / "vehicle_images").iterdir())
    assert scan(client, driver, toll_id=gate)["gate_decision"] == "OPEN"
    assert balance(client, driver) == 220


def test_concurrent_review_approval_commits_one_decision(client, driver, admin, gate):
    scan(client, driver, toll_id=gate, confidence=0.2)
    [review] = get(client, "admin/reviews", admin)
    ready = Barrier(2)

    def approve():
        ready.wait(timeout=10)
        return client.post(
            f"/api/admin/reviews/{review['id']}/approve", headers=admin,
            json={"corrected_plate": "س ص ع ٥٦٧٨"},
        ).status_code

    with ThreadPoolExecutor(max_workers=2) as workers:
        results = [workers.submit(approve) for _ in range(2)]
        assert sorted(r.result() for r in results) == [200, 409]
    assert balance(client, driver) == 220
    assert len(get(client, "transactions", driver)) == len(get(client, "admin/audit-logs", admin)) == 1


def test_upload_limits_and_protected_media(client, driver, admin, gate, monkeypatch):
    assert upload(client, driver, toll_id=gate, content=b"plain text").status_code == 400
    with monkeypatch.context() as small:
        small.setattr(settings, "MAX_IMAGE_PIXELS", 10)
        assert upload(client, driver, toll_id=gate).is_client_error
    with monkeypatch.context() as small:
        small.setattr(settings, "MAX_UPLOAD_SIZE_BYTES", 24)
        assert upload(client, driver, toll_id=gate).is_client_error
    metadata = Image.Exif()
    metadata[274] = 6   # Camera stored width and height rotated by 90 degrees.
    metadata[315] = "private camera owner"
    record = scan(client, driver, toll_id=gate, content=photo("JPEG", exif=metadata), confidence=0.1)
    other = register(client)
    url = "/api/media/" + record["original_image_path"]
    assert client.get(url).status_code == 401
    assert client.get(url, headers=other).status_code in (403, 404)
    for authorized in (driver, admin):
        response = client.get(url, headers=authorized)
        assert response.status_code == 200 and response.headers["Cache-Control"] == "private, no-store"
        with Image.open(BytesIO(response.content)) as img:
            assert img.size == (5, 7) and not img.getexif()
    assert len(get(client, "recognition/history", driver)) == 1


def test_production_upload_uses_ai_interface(client, driver, gate, monkeypatch):
    monkeypatch.setattr(settings, "APP_ENV", "production")
    for email, password in [("admin@saree.eg", "Admin@1234"), ("driver@saree.eg", "Driver@1234")]:
        assert client.post("/api/auth/login", json={"email": email, "password": password}).status_code == 401
    assert upload(client, driver, toll_id=gate).is_client_error
    record = scan(client, driver, toll_id=gate, plate=None, confidence=None)
    assert record["status"] == "PENDING_REVIEW"
    assert get(client, "transactions", driver) == []


@pytest.mark.parametrize("reading", ["complete", "partial", "error"])
def test_real_upload_keeps_plate_evidence_and_gates_payment(
    client, driver, admin, gate, monkeypatch, reading,
):
    from app.ai import alpr_v10, ocr_engine, plate_detector

    def localize(frame):
        return plate_detector.PlateDetection((1, 1, 6, 4), frame.original[1:4, 1:6], 0.9, "yolo")

    def read(frame, detection):
        assert detection.crop.shape[:2] == (3, 5)
        if reading == "error":
            raise RuntimeError("OCR backend unavailable")
        return ocr_engine.OCRResult(
            text="س ص ع ٥٦٧٨", confidence=0.80, engine="test", error=None, complete=reading == "complete"
        )

    monkeypatch.setattr(alpr_v10, "detect_plate", localize)
    monkeypatch.setattr(alpr_v10, "read_plate", read)
    record = scan(client, driver, toll_id=gate, plate=None, confidence=None)
    assert record["processing_time_ms"] > 0
    for field in ("cropped_plate_path", "result_image_path"):
        response = client.get("/api/media/" + record[field], headers=driver)
        assert response.status_code == 200
        with Image.open(BytesIO(response.content)) as saved:
            assert saved.size == ((5, 3) if field == "cropped_plate_path" else (7, 5))
    if reading != "complete":
        assert record["status"] == "PENDING_REVIEW"
        assert record["confidence_score"] == (0 if reading == "error" else 0.80)
        assert get(client, "admin/reviews", admin)[0]["recognition_id"] == record["id"]
        assert balance(client, driver) == 250 and get(client, "transactions", driver) == []
    else:
        assert (record["status"], record["normalized_ocr_text"]) == ("AUTO_MATCHED", "سصع5678")
        assert balance(client, driver) == 220

    # A rejected upload must remove only its own source, crop and annotated image.
    files_before = set(settings.STORAGE_DIR.rglob("*.jpg")) | set(settings.STORAGE_DIR.rglob("*.png"))
    rejected = upload(client, driver, toll_id=2**31, plate=None, confidence=None)
    assert rejected.status_code == 404
    assert set(settings.STORAGE_DIR.rglob("*.jpg")) | set(settings.STORAGE_DIR.rglob("*.png")) == files_before


def test_admin_vehicle_management_filters_and_reports(client, admin, driver, gate):
    users = get(client, "admin/users", admin)
    assert all("hashed_password" not in u for u in users)
    owner_id = get(client, "auth/me", driver)["id"]
    created = client.post("/api/admin/vehicles", headers=admin, json={**car(), "owner_id": owner_id})
    assert created.status_code == 201, created.text
    vehicle = created.json()
    url = f"/api/admin/vehicles/{vehicle['id']}"
    assert any(v["id"] == vehicle["id"] for v in get(client, "admin/vehicles", admin))
    assert client.put(url, headers=admin, json={"color": "أحمر"}).json()["color"] == "أحمر"
    assert client.post("/api/wallet/top-up", headers=driver, json={"amount": 10}).is_success
    scan(client, admin, toll_id=gate, plate=vehicle["plate_number"])
    scan(client, driver, toll_id=gate, confidence=0.60)
    day = utc_now().date().isoformat()
    query = {"plate": vehicle["normalized_plate"], "date_from": day, "date_to": day, "status": "SUCCESS"}
    rows = client.get("/api/admin/transactions", headers=admin, params=query).json()
    assert len(rows) == 1 and rows[0]["vehicle_id"] == vehicle["id"]
    for changed in [{"status": "FAILED"}, {"date_from": "2001-01-01", "date_to": "2001-01-02"}]:
        assert client.get("/api/admin/transactions", headers=admin, params={**query, **changed}).json() == []
    dashboard = get(client, "admin/dashboard", admin)
    assert Decimal(str(dashboard["total_revenue"])) == 40
    assert dashboard["pending_reviews"] == 1 and dashboard["total_transactions"] == 2
    assert Decimal(str(dashboard["daily_revenue"][-1]["revenue"])) == 40
    passages = {row["vehicle_type"]: row["passages"] for row in dashboard["traffic_by_vehicle_type"]}
    assert passages["light_truck"] == 1 and sum(passages.values()) == 1
    reports = get(client, "admin/reports", admin)
    assert Decimal(str(reports["total_revenue"])) == 40 and reports["total_recognitions"] == 2
    assert reports["payment_breakdown"] == {"SUCCESS": 1, "FAILED": 0, "PENDING": 0}
    assert reports["ai_confidence"]["below_threshold"] == reports["ai_confidence"]["at_or_above_threshold"] == 1
    busiest_gate = next(g for g in reports["traffic_by_gate"] if g["toll_location_id"] == gate)
    assert (busiest_gate["recognitions"], busiest_gate["passages"]) == (2, 1)
    assert client.delete(url, headers=admin).is_success
    assert balance(client, driver) == 220
