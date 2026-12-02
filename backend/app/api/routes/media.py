from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from app.api.dependencies import CurrentUser, Db
from app.models import RecognitionRecord
from app.services.media_service import media_path
from app.services.recognition_service import visible_recognitions


router = APIRouter(prefix="/media", tags=["Media"])
_PATH_COLUMNS = {
    "vehicle_images": RecognitionRecord.original_image_path,
    "plate_images": RecognitionRecord.cropped_plate_path,
    "recognition_results": RecognitionRecord.result_image_path,
}


@router.get("/{category}/{filename}", response_class=FileResponse)
def read_image(category: str, filename: str, db: Db, user: CurrentUser):
    target = media_path(category, filename)
    query = visible_recognitions(user).where(_PATH_COLUMNS[category] == f"{category}/{filename}")
    if db.scalar(query.limit(1)) is None or not target.is_file():
        raise HTTPException(404, "Image not found")
    return FileResponse(target, headers={"Cache-Control": "private, no-store",
                                         "X-Content-Type-Options": "nosniff"})
