import bcrypt
from sqlalchemy import Connection, select
from sqlalchemy.orm import Session

from app.models import TollFee, TollLocation, User, Vehicle, Wallet
from app.utils.plate_normalizer import normalize_egyptian_plate

TOLL_LOCATIONS = (
    ("بوابة مصر - إسكندرية الصحراوي", "طريق مصر إسكندرية الصحراوي"),
    ("بوابة طريق السويس", "طريق القاهرة السويس"),
    ("بوابة العين السخنة", "طريق القطامية العين السخنة"),
    ("بوابة الدائري الإقليمي", "الطريق الدائري الإقليمي"),
)
TOLL_FEES = {"sedan": 20, "microbus": 30, "light_truck": 40, "heavy_truck": 75}
DEMO_VEHICLES = (
    ("أ ب ج ١٢٣٤", "sedan", "أبيض", "تويوتا كورولا"),
    ("س ص ع ٥٦٧٨", "microbus", "فضي", "تويوتا هايس"),
)


def reserve_sqlite_writer(connection: Connection) -> None:
    """Serialize startup workers before they check which tables or rows exist."""
    # A caller may already hold the SQLite transaction from schema creation.
    if connection.dialect.name == "sqlite" and not connection.connection.driver_connection.in_transaction:
        connection.exec_driver_sql("BEGIN IMMEDIATE")


def _seed_user(
    db: Session,
    email: str,
    password: str,
    full_name: str,
    role: str,
    phone: str | None = None,
) -> User:
    user = db.scalar(select(User).where(User.email == email))
    if user is None:
        user = User(
            email=email,
            hashed_password=bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode("ascii"),
            full_name=full_name,
            role=role,
            phone=phone,
        )
        db.add(user)
        db.flush()
    return user


def _seed_driver_data(db: Session, driver: User) -> None:
    if db.scalar(select(Wallet.id).where(Wallet.user_id == driver.id)) is None:
        db.add(Wallet(user_id=driver.id, balance=250))

    for plate, vehicle_type, color, model in DEMO_VEHICLES:
        normalized = normalize_egyptian_plate(plate)
        vehicle_id = db.scalar(select(Vehicle.id).where(Vehicle.normalized_plate == normalized))
        if vehicle_id is None:
            db.add(
                Vehicle(
                    owner_id=driver.id,
                    plate_number=plate,
                    normalized_plate=normalized,
                    vehicle_type=vehicle_type,
                    color=color,
                    model=model,
                )
            )


def _seed_tolls(db: Session) -> None:
    for name, highway in TOLL_LOCATIONS:
        location = db.scalar(select(TollLocation).where(TollLocation.name == name))
        if location is None:
            location = TollLocation(name=name, highway=highway)
            db.add(location)
            db.flush()

        fee_types = select(TollFee.vehicle_type).where(TollFee.toll_location_id == location.id)
        existing_types = set(db.scalars(fee_types))
        for vehicle_type, amount in TOLL_FEES.items():
            if vehicle_type not in existing_types:
                db.add(
                    TollFee(toll_location_id=location.id, vehicle_type=vehicle_type, amount=amount)
                )


def seed_db(db: Session) -> None:
    """Insert missing demo data and commit it as one transaction."""
    try:
        reserve_sqlite_writer(db.connection())
        _seed_user(db, "admin@saree.eg", "Admin@1234", "مسؤول النظام", "admin")
        driver = _seed_user(
            db, "driver@saree.eg", "Driver@1234", "السائق التجريبي", "driver", "01012345678"
        )
        _seed_driver_data(db, driver)
        _seed_tolls(db)
        db.commit()
    except Exception:
        db.rollback()
        raise
