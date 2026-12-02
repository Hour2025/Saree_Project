from datetime import datetime

from pydantic import BaseModel, ConfigDict, computed_field


class RecognitionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int | None
    vehicle_id: int | None
    toll_location_id: int
    original_image_path: str
    cropped_plate_path: str | None
    result_image_path: str | None
    raw_ocr_text: str | None
    normalized_ocr_text: str | None
    confidence_score: float
    processing_time_ms: float
    status: str
    gate_decision: str
    created_at: datetime

    @computed_field
    @property
    def original_image_url(self) -> str:
        return f"/api/media/{self.original_image_path}"
