from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np


@dataclass(frozen=True)
class ProcessedImage:
    original: np.ndarray
    resized: np.ndarray
    enhanced_gray: np.ndarray


def preprocess_image(image_path: Path, max_side: int = 1280) -> ProcessedImage:
    """Keep the source resolution for OCR, and bound localization work."""
    # imdecode also supports Unicode paths on Windows.
    encoded = np.fromfile(image_path, dtype=np.uint8)
    if not encoded.size:
        raise ValueError("Empty image")
    original = cv2.imdecode(encoded, cv2.IMREAD_COLOR)
    if original is None:
        raise ValueError("Unreadable image")
    height, width = original.shape[:2]
    scale = min(1.0, max_side / max(height, width))
    resized = original
    if scale < 1.0:
        size = (max(1, round(width * scale)), max(1, round(height * scale)))
        resized = cv2.resize(original, size, interpolation=cv2.INTER_AREA)
    gray = cv2.cvtColor(resized, cv2.COLOR_BGR2GRAY)
    denoised = cv2.bilateralFilter(gray, 5, 35, 35)
    contrast = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8)).apply(denoised)
    blurred = cv2.GaussianBlur(contrast, (0, 0), 1.0)
    sharpened = cv2.addWeighted(contrast, 1.5, blurred, -0.5, 0)
    return ProcessedImage(original, resized, sharpened)
