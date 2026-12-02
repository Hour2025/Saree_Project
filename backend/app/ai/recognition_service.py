import logging
from dataclasses import dataclass
from math import isfinite
from pathlib import Path
from time import perf_counter

from app.core.config import settings
from app.utils.plate_normalizer import normalize_egyptian_plate


logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class RecognitionResult:
    plate_text: str
    confidence: float
    normalized_text: str
    processing_time_ms: float
    original_image_path: str
    cropped_plate_path: str | None
    result_image_path: str | None
    detector_method: str | None
    plate_box: tuple[int, int, int, int] | None
    ocr_engine: str | None
    error: str | None
    complete: bool

    @property
    def requires_review(self) -> bool:
        return (
            self.error is not None or not self.complete or not self.normalized_text
            or self.confidence <= 0 or self.confidence < settings.CONFIDENCE_THRESHOLD
        )


def analyze_vehicle_image(
    image_path: Path, *, storage_dir: Path | None = None,
    simulated_plate: str | None = None, simulated_confidence: float | None = None,
) -> RecognitionResult:
    """Analyze one image without a database connection or any payment side effects."""
    started = perf_counter()
    root = (storage_dir or settings.STORAGE_DIR).resolve()
    source = image_path.resolve()
    original = source.relative_to(root).as_posix() if source.is_relative_to(root) else str(source)
    if (simulated_plate is not None or simulated_confidence is not None) and (
        settings.APP_ENV not in ("test", "development")
    ):
        raise ValueError("Simulated recognition is disabled")

    text, confidence = "", 0.0
    crop_path = result_path = method = engine = error = None
    box = None
    complete = False
    if simulated_plate is None or simulated_confidence is None:
        try:
            # Keep API startup and simulated scans independent of native/model availability.
            from app.ai.preprocessing import preprocess_image
            from app.ai.plate_detector import detect_plate, save_detection_images

            frame = preprocess_image(source)
            detection = detect_plate(frame)
            crop_path, result_path = save_detection_images(frame, detection, storage_dir=storage_dir)
            if detection is not None:
                method, box = detection.method, detection.box
                from app.ai.ocr_engine import read_plate

                reading = read_plate(detection.crop)
                engine, error = reading.engine, reading.error
                text, confidence = reading.text.strip(), float(reading.confidence)
                complete = reading.complete
                if method == "yolo":
                    confidence = min(confidence, detection.confidence)
        except Exception as exc:
            # Keep any saved evidence and allow manual review even after a native library error.
            logger.exception("Image analysis failed")
            error = type(exc).__name__

    if simulated_plate is not None:
        text = simulated_plate
        complete = True
    if simulated_confidence is not None:
        confidence = simulated_confidence
    normalized = normalize_egyptian_plate(text)
    if len(normalized) > 64:
        normalized = ""
        error = "Recognized text exceeds the plate field length"
    if not normalized or error or not isfinite(confidence) or not 0 <= confidence <= 1:
        confidence = 0.0

    return RecognitionResult(
        plate_text=text, confidence=confidence, normalized_text=normalized,
        processing_time_ms=(perf_counter() - started) * 1000,
        original_image_path=original, cropped_plate_path=crop_path, result_image_path=result_path,
        detector_method=method, plate_box=box, ocr_engine=engine, error=error, complete=complete,
    )
