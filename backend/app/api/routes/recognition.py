from typing import Annotated

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from app.api.dependencies import CurrentUser, Db, RecordId
from app.core.config import settings
from app.models import RecognitionRecord
from app.schemas.recognition import RecognitionRead
from app.services.media_service import save_vehicle_image
from app.services.recognition_service import create_recognition, visible_recognitions


router = APIRouter(prefix="/recognition", tags=["Recognition"])


@router.post("/upload", response_model=RecognitionRead)
def upload(
    db: Db, user: CurrentUser,
    file: Annotated[UploadFile, File()],
    toll_location_id: Annotated[int, Form(gt=0, le=2**63 - 1)],
    simulated_plate: Annotated[str | None, Form(max_length=64)] = None,
    simulated_confidence: Annotated[float | None, Form(ge=0, le=1, allow_inf_nan=False)] = None,
):
    if (simulated_plate is not None or simulated_confidence is not None) and settings.APP_ENV not in (
        "development", "test"
    ):
        raise HTTPException(422, "Simulated recognition is disabled")
    image_path = save_vehicle_image(file.file)
    try:
        return create_recognition(db, user, toll_location_id, image_path,
                                  simulated_plate, simulated_confidence)
    except Exception:
        (settings.STORAGE_DIR / image_path).unlink(missing_ok=True)
        raise


@router.get("/history", response_model=list[RecognitionRead])
def history(db: Db, user: CurrentUser):
    return db.scalars(visible_recognitions(user).order_by(RecognitionRecord.id.desc())).all()


@router.get("/{recognition_id}", response_model=RecognitionRead)
def detail(recognition_id: RecordId, db: Db, user: CurrentUser):
    record = db.scalar(visible_recognitions(user).where(RecognitionRecord.id == recognition_id))
    if record is None:
        raise HTTPException(404, "Recognition not found")
    return record
