import re
from pathlib import Path
from typing import BinaryIO
from uuid import uuid4

from fastapi import HTTPException
from PIL import Image, ImageOps

from app.core.config import settings


MEDIA_CATEGORIES = {"vehicle_images", "plate_images", "recognition_results"}
SAFE_FILENAME = re.compile(r"[a-zA-Z0-9_-]{1,240}\.(?:jpg|jpeg|png|webp)", re.IGNORECASE | re.ASCII)
IMAGE_FORMATS = ("JPEG", "PNG", "WEBP")


def media_path(category: str, filename: str) -> Path:
    if category not in MEDIA_CATEGORIES or not SAFE_FILENAME.fullmatch(filename):
        raise HTTPException(404, "Image not found")
    root = settings.STORAGE_DIR.resolve()
    folder = root / category
    target = folder / filename
    # Check both directory and file, including existing symlinks and junctions.
    if folder.resolve() != folder or target.resolve() != target:
        raise HTTPException(404, "Image not found")
    return target


def _decode_image(stream: BinaryIO) -> tuple[Image.Image, str]:
    stream.seek(0, 2)
    if stream.tell() > settings.MAX_UPLOAD_SIZE_BYTES:
        raise HTTPException(413, "Image exceeds the upload size limit")
    stream.seek(0)
    try:
        with Image.open(stream, formats=IMAGE_FORMATS) as source:
            if source.width * source.height > settings.MAX_IMAGE_PIXELS:
                raise HTTPException(400, "Image exceeds the pixel limit")
            source.verify()
        stream.seek(0)
        with Image.open(stream, formats=IMAGE_FORMATS) as source:
            is_jpeg = source.format == "JPEG"
            with ImageOps.exif_transpose(source) as upright:
                has_alpha = "A" in upright.getbands() or "transparency" in upright.info
                clean = upright.convert("RGBA" if has_alpha else "RGB")
                clean.info.clear()
                return clean, "jpg" if is_jpeg else "png"
    except (OSError, SyntaxError, ValueError, Image.DecompressionBombError) as exc:
        raise HTTPException(400, "Invalid JPEG, PNG or WebP image") from exc


def save_vehicle_image(stream: BinaryIO) -> str:
    clean, extension = _decode_image(stream)
    with clean:
        filename = f"{uuid4().hex}.{extension}"
        target = media_path("vehicle_images", filename)
        target.parent.mkdir(parents=True, exist_ok=True)
        output = target.open("xb")
        try:
            with output:
                clean.save(output, format="JPEG" if extension == "jpg" else "PNG")
        except Exception:
            target.unlink(missing_ok=True)
            raise
    return f"vehicle_images/{filename}"
