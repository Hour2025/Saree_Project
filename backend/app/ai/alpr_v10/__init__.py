"""Saree adapter for the Egyptian E3 image pipeline."""

from dataclasses import dataclass
from math import ceil, floor, isfinite

from app.ai.ocr_engine import OCRResult, _is_complete_plate
from app.ai.plate_detector import PlateDetection
from app.ai.preprocessing import ImageFrame


@dataclass(frozen=True)
class E3Detection(PlateDetection):
    # E3 pads the floating-point model box before rounding its recognition crop.
    model_box: tuple[float, float, float, float]


def detect_plate(frame: ImageFrame) -> E3Detection | None:
    # Python's import lock initializes the three module-level models once per worker.
    from . import engine

    with engine._ENGINE_LOCK:
        detections = engine.detect_all(frame.original)
    if not detections:
        return None
    best = detections[0]  # Engine sorts by descending detector confidence.
    x1, y1, x2, y2 = best["box"]
    height, width = frame.original.shape[:2]
    left, top = max(0, floor(x1)), max(0, floor(y1))
    right, bottom = min(width, ceil(x2)), min(height, ceil(y2))
    score = float(best["confidence"])
    if right <= left or bottom <= top or not 0 <= score <= 1:
        raise ValueError("Invalid ALPR detection")
    crop = frame.original[top:bottom, left:right]
    return E3Detection((left, top, right, bottom), crop, score, "alpr_v10", tuple(best["box"]))


def read_plate(frame: ImageFrame, detection: E3Detection) -> OCRResult:
    from . import engine

    with engine._ENGINE_LOCK:
        candidate = engine.recognize(frame.original, detection.model_box, "E3_Dual_Model_Voting")
    text = f"{candidate['letters']} {candidate['numbers']}".strip()
    score = float(candidate["confidence"])
    if not isfinite(score) or not 0 <= score <= 1:
        raise ValueError("Invalid ALPR reading confidence")
    return OCRResult(text, score, "alpr_v10_e3",
                     complete=candidate["format_valid"] and _is_complete_plate(text))
