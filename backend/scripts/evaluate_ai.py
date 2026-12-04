"""Measure a single pass through the upload analysis pipeline on the local samples."""

import argparse
import sys
from collections import Counter
from pathlib import Path
from statistics import fmean
from tempfile import TemporaryDirectory

from PIL import Image

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))

from app.ai.recognition_service import analyze_vehicle_image


def best_plate_iou(image: Path, labels_dir: Path, box: tuple | None) -> float | None:
    """Best overlap of the single returned candidate with any class-0 plate in the image."""
    label_file = labels_dir / f"{image.stem}.txt"
    with Image.open(image) as source:
        width, height = source.size
    scores = []
    for line in label_file.read_text(encoding="utf-8-sig").splitlines():
        if not line.strip():
            continue
        cls, cx, cy, w, h = map(float, line.split())
        if cls != 0:
            continue
        if box is None:
            scores.append(0.0)
            continue
        left, top = (cx - w / 2) * width, (cy - h / 2) * height
        right, bottom = (cx + w / 2) * width, (cy + h / 2) * height
        x1, y1, x2, y2 = box
        intersection = (max(0, min(right, x2) - max(left, x1))
                        * max(0, min(bottom, y2) - max(top, y1)))
        union = w * width * h * height + (x2 - x1) * (y2 - y1) - intersection
        scores.append(intersection / union if union > 0 else 0.0)
    return max(scores, default=None)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--samples", type=Path, default=BACKEND.parent / "dataset" / "samples")
    parser.add_argument("--labels-dir", type=Path, help="Optional YOLO label directory for these samples")
    args = parser.parse_args()
    if not args.samples.is_dir():
        parser.error(f"Sample directory does not exist: {args.samples}")
    images = sorted(path for path in args.samples.iterdir()
                    if path.is_file() and path.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"})
    if not images:
        parser.error(f"No supported sample images in {args.samples}")

    results = []
    overlaps = []
    with TemporaryDirectory(prefix="saree-evaluation-") as temporary:
        for image in images:
            result = analyze_vehicle_image(image, storage_dir=Path(temporary))
            results.append(result)
            if args.labels_dir:
                try:
                    overlap = best_plate_iou(image, args.labels_dir, result.plate_box)
                except (OSError, ValueError) as exc:
                    parser.error(f"Cannot evaluate the YOLO label for {image.name}: {exc}")
                if overlap is not None:
                    overlaps.append(overlap)
            print(f"{image.name} | {result.detector_method or '—'} | {result.ocr_engine or '—'}"
                  f" | {result.plate_text!r} | {result.confidence:.3f}"
                  f" | {result.processing_time_ms:.0f} ms"
                  + (f" | {result.error}" if result.error else ""), flush=True)

    total = len(results)
    detected = sum(r.cropped_plate_path is not None for r in results)
    recognized = sum(bool(r.plate_text.strip()) for r in results)
    engines = Counter(r.ocr_engine for r in results if r.ocr_engine)
    print(f"\nعدد الصور: {total}")
    print(f"إنتاج قصاصة مرشحة للوحة: {detected}/{total} ({detected / total:.1%})")
    if overlaps:
        hits = sum(iou >= 0.50 for iou in overlaps)
        print(f"تحديد صحيح للوحة عند IoU ≥ 0.50 بين الصور الموسومة بلوحة: "
              f"{hits}/{len(overlaps)} ({hits / len(overlaps):.1%})")
    print(f"قراءات OCR غير الفارغة: {recognized}/{total} ({recognized / total:.1%})")
    print(f"متوسط ثقة القراءة على جميع الصور: {fmean(r.confidence for r in results):.4f}")
    print(f"قراءات اجتازت شروط المطابقة الآلية: {sum(not r.requires_review for r in results)}/{total}")
    print(f"متوسط زمن المعالجة شاملاً التهيئة لأول صورة: "
          f"{fmean(r.processing_time_ms for r in results):.1f} ms")
    print(f"صور أبلغ المحرك عن خطأ في معالجتها: {sum(r.error is not None for r in results)}")
    print("محركات OCR المستخدمة:", dict(engines))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
