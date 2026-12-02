from __future__ import annotations

from dataclasses import dataclass
from functools import lru_cache
import re
from typing import Any

import cv2
import numpy as np

from app.utils.plate_normalizer import normalize_egyptian_plate


@dataclass(slots=True)
class OCRResult:
    text: str
    confidence: float
    engine: str | None = None
    error: str | None = None
    complete: bool = False


def _is_complete_plate(text: str) -> bool:
    """التحقق من أن النص المستخرج يحتوي على حروف وأرقام كافية للوحة مصرية."""
    normalized = normalize_egyptian_plate(text)
    if len(normalized) < 4:
        return False
    has_letters = bool(re.search(r"[\u0621-\u064AA-Za-z]", normalized))
    has_digits = bool(re.search(r"[0-9]", normalized))
    return has_letters and has_digits


def _prepare_plate_for_ocr(crop: np.ndarray) -> np.ndarray:
    """تحسين قصاصة اللوحة قبل تمريرها لمحرك الـ OCR."""
    if crop.ndim == 2:
        gray = crop
    else:
        gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)

    h, w = gray.shape[:2]
    if w < 180 and w > 0:
        scale = 180.0 / w
        gray = cv2.resize(
            gray,
            (int(w * scale), max(1, int(h * scale))),
            interpolation=cv2.INTER_CUBIC,
        )

    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    return clahe.apply(gray)


@lru_cache(maxsize=1)
def _get_easyocr_reader() -> Any:
    import easyocr

    return easyocr.Reader(["ar", "en"], gpu=False, verbose=False)


def read_plate(crop: np.ndarray | None) -> OCRResult:
    """استخراج نص اللوحة ونسبة الثقة باستخدام EasyOCR (مع معالجة آمنة للأخطاء)."""
    if crop is None or not isinstance(crop, np.ndarray) or crop.size == 0:
        return OCRResult(
            text="",
            confidence=0.0,
            engine=None,
            error="Empty plate crop",
            complete=False,
        )

    prepared = _prepare_plate_for_ocr(crop)

    try:
        reader = _get_easyocr_reader()
        detections = reader.readtext(prepared, detail=1, paragraph=False)
    except ImportError:
        return OCRResult(
            text="",
            confidence=0.0,
            engine=None,
            error="EasyOCR is not installed in this environment",
            complete=False,
        )
    except Exception as exc:
        return OCRResult(
            text="",
            confidence=0.0,
            engine="easyocr",
            error=str(exc),
            complete=False,
        )

    if not detections:
        return OCRResult(
            text="",
            confidence=0.0,
            engine="easyocr",
            error=None,
            complete=False,
        )

    parts: list[str] = []
    confidences: list[float] = []
    for item in detections:
        if len(item) >= 3:
            text_part = str(item[1]).strip()
            conf = float(item[2])
            if text_part:
                parts.append(text_part)
                confidences.append(conf)

    raw_text = " ".join(parts).strip()
    avg_conf = round(sum(confidences) / len(confidences), 4) if confidences else 0.0

    return OCRResult(
        text=raw_text,
        confidence=avg_conf,
        engine="easyocr",
        error=None,
        complete=_is_complete_plate(raw_text),
    )