import logging
from dataclasses import dataclass
from functools import lru_cache
from math import isfinite, log
from pathlib import Path
from threading import Lock
from uuid import uuid4

import cv2
import numpy as np

from app.ai.preprocessing import ImageFrame, ProcessedImage
from app.services.media_service import media_path


WEIGHTS_PATH = Path(__file__).parent / "weights" / "plate_detector.pt"
logger = logging.getLogger(__name__)
_model_lock = Lock()
Box = tuple[int, int, int, int]


@dataclass(frozen=True)
class PlateDetection:
    box: Box  # Left, top, right, bottom in the original image; upper bounds exclusive.
    crop: np.ndarray
    confidence: float  # A ranking heuristic for contours, model confidence for YOLO.
    method: str


@lru_cache(maxsize=1)
def _load_yolo(weights: Path, modified_ns: int):
    """Load once per weights version, including failures until the file changes."""
    try:
        from ultralytics import YOLO

        return YOLO(str(weights), task="detect")
    except Exception:
        logger.warning("Could not load local YOLO plate weights; using contours", exc_info=True)
        return None


def _yolo_box(model, image: np.ndarray) -> tuple[Box, float] | None:
    predictions = model.predict(source=image, conf=0.25, verbose=False, save=False)
    boxes = predictions[0].boxes
    if boxes is None or not len(boxes):
        return None
    index = int(boxes.conf.argmax().item())
    coords = boxes.xyxy[index].tolist()
    confidence = float(boxes.conf[index].item())
    if not all(isfinite(v) for v in [*coords, confidence]) or not 0 <= confidence <= 1:
        return None
    return tuple(round(v) for v in coords), confidence


def _glyph_score(gray: np.ndarray) -> float:
    """Check for a row of distinct, dark character-sized strokes."""
    height, width = gray.shape
    patch = cv2.resize(gray, (round(48 * width / height), 48))
    _, ink = cv2.threshold(patch, 0, 255, cv2.THRESH_BINARY_INV | cv2.THRESH_OTSU)
    _, _, stats, centers = cv2.connectedComponentsWithStats(ink)
    glyph_y = [
        center[1]
        for (x, y, w, h, area), center in zip(stats[1:], centers[1:])
        if 1 < x < patch.shape[1] - w and 0 < y < 48 - h
        and 6 <= h <= 39 and 2 <= w <= 1.8 * h and area >= 0.08 * w * h
    ]
    if len(glyph_y) < 3:
        return 0.0
    aligned = max(sum(abs(y - other) <= 7 for other in glyph_y) for y in glyph_y)
    return min(1.0, aligned / 6) if aligned >= 3 else 0.0


def _contour_box(gray: np.ndarray) -> tuple[Box, float] | None:
    height, width = gray.shape
    # Borders survive edge closing. Black-hat morphology also finds groups of
    # dark characters on light plates whose border blends into the vehicle.
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (13, 5))
    edges = cv2.Canny(gray, 60, 170)
    borders = cv2.morphologyEx(edges, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    dark = cv2.morphologyEx(gray, cv2.MORPH_BLACKHAT, kernel)
    _, strokes = cv2.threshold(dark, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)
    groups = cv2.morphologyEx(strokes, cv2.MORPH_CLOSE, kernel)
    candidates = {}
    for mask in (borders, groups):
        contours, _ = cv2.findContours(mask, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
        for contour in contours:
            x, y, w, h = cv2.boundingRect(contour)
            if w < max(22, 0.02 * width) or h < 9 or not 1.3 <= w / h <= 6.0:
                continue
            if w * h > 0.72 * width * height:
                continue
            rectangularity = cv2.contourArea(contour) / (w * h)
            if rectangularity < 0.53:
                continue
            shape_score = max(0.0, 1 - abs(log(w / h / 2.9)))
            rank = 0.55 * rectangularity + 0.45 * shape_score
            box = (x, y, x + w, y + h)
            candidates[box] = max(candidates.get(box, 0), rank)

    best = None
    for box in sorted(candidates, key=candidates.get, reverse=True)[:100]:
        x, y, right, bottom = box
        patch = gray[y:bottom, x:right]
        contrast = float(patch.std())
        if contrast < 19:
            continue
        glyphs = _glyph_score(patch)
        if not glyphs:
            continue
        brightness = min(float(patch.mean()) / 175, 1.0)
        score = 0.40 * candidates[box] + 0.40 * glyphs + 0.20 * brightness
        if score >= 0.72 and (best is None or score > best[1]):
            best = box, score
    return best


def detect_plate(frame: ProcessedImage) -> PlateDetection | None:
    method = "contour"
    candidate = None
    if WEIGHTS_PATH.is_file():
        try:
            # The Ultralytics predictor keeps mutable state across calls.
            with _model_lock:
                model = _load_yolo(WEIGHTS_PATH, WEIGHTS_PATH.stat().st_mtime_ns)
                if model is not None:
                    candidate = _yolo_box(model, frame.resized)
                    method = "yolo"
        except Exception:
            logger.warning("YOLO inference failed; using contours", exc_info=True)
    if method == "contour":
        candidate = _contour_box(frame.enhanced_gray)
    if candidate is None:
        return None

    (left, top, right, bottom), score = candidate
    height, width = frame.original.shape[:2]
    y_scale = height / frame.resized.shape[0]
    x_scale = width / frame.resized.shape[1]
    left = max(0, round(left * x_scale))
    top = max(0, round(top * y_scale))
    right = min(width, round(right * x_scale))
    bottom = min(height, round(bottom * y_scale))
    if right <= left or bottom <= top:
        return None
    crop = frame.original[top:bottom, left:right].copy()
    return PlateDetection((left, top, right, bottom), crop, score, method)


def save_detection_images(
    frame: ImageFrame, detection: PlateDetection | None, *, storage_dir: Path | None = None
) -> tuple[str | None, str]:
    """Save a source-resolution crop and an annotated overview for review."""
    annotated = frame.resized.copy()
    filename = f"{uuid4().hex}.jpg"
    crop_path = None
    outputs = []
    label = "No plate candidate"
    if detection is not None:
        height, width = frame.original.shape[:2]
        sy, sx = annotated.shape[0] / height, annotated.shape[1] / width
        x, y, right, bottom = detection.box
        cv2.rectangle(annotated, (int(x * sx), int(y * sy)),
                      (int((right - 1) * sx), int((bottom - 1) * sy)), (0, 220, 0), 2)
        label = f"Plate candidate ({detection.method})"
        crop_path = f"plate_images/{filename}"
        outputs.append(("plate_images", detection.crop))
    cv2.putText(annotated, label, (8, 23), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 0), 3, cv2.LINE_AA)
    cv2.putText(annotated, label, (8, 23), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 1, cv2.LINE_AA)
    outputs.append(("recognition_results", annotated))

    created = []
    try:
        for category, pixels in outputs:
            target = (media_path(category, filename) if storage_dir is None
                      else Path(storage_dir) / category / filename)
            target.parent.mkdir(parents=True, exist_ok=True)
            ok, encoded = cv2.imencode(".jpg", pixels, [cv2.IMWRITE_JPEG_QUALITY, 95])
            if not ok:
                raise OSError("Could not encode recognition image")
            with target.open("xb") as handle:
                created.append(target)
                handle.write(encoded.tobytes())
    except Exception:
        for path in created:
            path.unlink(missing_ok=True)
        raise
    return crop_path, f"recognition_results/{filename}"
