# Automatic number plate recognition (ANPR)

Saree’ uses a replaceable plate **detector** followed by an Arabic/English **text reader**. The supplied checkout has an OpenCV contour detector and an integration point for a trained YOLO checkpoint. The expected `backend/app/ai/weights/plate_detector.pt` was absent at verification. All measured results below used the contour detector.

## Pipeline and confidence gate

| Stage | Implementation | What happens |
| --- | --- | --- |
| Preprocessing | `backend/app/ai/preprocessing.py` | OpenCV decodes the image, retains the original for cropping and reduces the longest side to at most 1,280 px for localization. Grayscale, bilateral filtering, CLAHE and sharpening prepare the contour input. |
| Plate detection | `backend/app/ai/plate_detector.py` | Without usable weights, contours from edge and black-hat masks are ranked using geometry, contrast and aligned glyphs. With a loaded YOLO detector, inference uses a 0.25 detection threshold and selects the highest-confidence box. Coordinates are mapped back to the source resolution. |
| Evidence | `save_detection_images` in the detector | Saves a source-resolution candidate under `plate_images/` when found, and an annotated overview under `recognition_results/` when preprocessing and evidence writing succeed. An overview can explicitly show that no candidate was found. |
| OCR | `backend/app/ai/ocr_engine.py` | The crop is converted to grayscale, enlarged to 180 px wide if narrower, and contrast-enhanced with CLAHE. A cached CPU EasyOCR reader for `ar` and `en` returns text fragments. The engine joins nonempty fragments and averages their scores. |
| Normalization | `backend/app/utils/plate_normalizer.py` | Produces the same comparison key as vehicle registration. Real OCR is considered complete when the normalized text has at least four characters, at least one Arabic-range or Latin letter and at least one ASCII digit after normalization. |
| Confidence gating | `backend/app/ai/recognition_service.py` | On the contour path the score comes from OCR. On the YOLO path it is the lower of the OCR and detector scores. An error, incomplete/empty reading, zero score or score below `CONFIDENCE_THRESHOLD` requires review. At exactly 0.80 a complete, otherwise valid reading passes the default gate. |
| Settlement | `backend/app/services/recognition_service.py` | An uncertain reading gets a `ManualReview` without a debit. An accepted reading proceeds to the registered-vehicle lookup, permissions, duplicate guard, fee and balance checks. |

A missing OCR dependency or reader failure can still produce a reviewable upload. The relative evidence paths and processing time travel with the recognition. With both simulation fields supplied in development/test, the orchestrator takes the supplied reading and score and skips image inference. The evaluator always calls the image path without simulation fields.

## Measured OpenCV baseline — 4 December 2026

We ran `backend/scripts/evaluate_ai.py` on the 15 checked-in `saudi_*.jpg` files in `dataset/samples/`. The labeled runs used the matching class-0 YOLO files from the local test split at `E:\detection_dataset\test\labels`. All 15 sample images matched the corresponding test images by SHA-256. The repository includes the samples. Reproducing the localization comparison also requires those external annotations.

| Evaluator output | OpenCV + EasyOCR on CPU | Backend venv without EasyOCR |
| --- | ---: | ---: |
| Candidate crop produced | 8/15 (53.3%) | 8/15 (53.3%) |
| Candidate overlaps a reference plate at IoU ≥ 0.50 | 5/15 (33.3%) | 5/15 (33.3%) |
| Nonempty OCR output | 8/15 (53.3%) | 0/15 |
| Mean confidence over all 15 images | 0.2414 | 0.0000 |
| Mean elapsed time per image, including first initialization | 1,512.8 ms | 226.6 ms |
| Images reporting an engine error | 0 | 8 (reader unavailable on the eight crops) |

The OCR-enabled run used Windows, Python 3.11.9, OpenCV 5.1.0, EasyOCR 1.7.2 and PyTorch 2.15.0+cpu. The evaluator's FastAPI/Pydantic dependencies were loaded from a temporary directory. The project venv used for the backend tests was Python 3.13.7 and had OpenCV available. Both columns report separate runs of the same labeled sample set. Timings include local machine load and the first initialization within each run.

**What the numbers support.** IoU compares the selected candidate with the best overlapping class-0 reference box, counting a missing candidate as a miss. It measures localization on these 15 images. A nonempty OCR output only establishes that the reader returned characters. On `saudi_002098.jpg` it returned `TOYOTA` with confidence 0.926, which fails the digit requirement. The other images scored below 0.80. From the printed readings and the implemented gate, all 15 would therefore require review at the default threshold. The evaluator itself creates no payments or reviews.

The sample set has Saudi-named images and box labels. The evaluator has no reference text comparison. **Exact Egyptian plate-reading accuracy remains unmeasured**, as do trained-YOLO performance and generalization to Egyptian toll cameras.

## Reproduce the evaluation

From `backend/` use the interpreter with the intended OpenCV and EasyOCR installation. The first command evaluates the bundled images. The second adds IoU measurement if you have the matching annotations (replace the example path for your machine).

```powershell
.\venv\Scripts\python.exe scripts/evaluate_ai.py
.\venv\Scripts\python.exe scripts/evaluate_ai.py --samples ..\dataset\samples --labels-dir "E:\detection_dataset\test\labels"
```

Label files must share each image's stem and have one YOLO row per box (`class cx cy width height`, normalized coordinates). The script evaluates class 0, uses the best overlap if there are multiple class-0 boxes and excludes files with no class-0 plate from the IoU denominator. It prints the detector, reader, raw text, score, elapsed time and any error per image. Evaluation evidence is written in a temporary directory. For exact-read accuracy, a separate Egyptian test set with verified plate transcriptions and an exact normalized-text comparison would be needed.

## Install a trained YOLO detector

1. Obtain a trained single-class `license_plate` checkpoint. The repository's Colab helper takes a labeled dataset with `data.yaml` and train/validation/test splits. It fine-tunes `yolo11n.pt` on a GPU and copies the selected best checkpoint to `/content/plate_detector.pt` by default. [Colab training script and invocation](train_yolo_colab.py)
2. Install the inference library in the **backend interpreter** and place the trained checkpoint at the exact path below. Run these commands in `backend/`. Substitute the actual downloaded file path.

   ```powershell
   .\venv\Scripts\python.exe -m pip install "ultralytics>=8.3,<9"
   New-Item -ItemType Directory -Force .\app\ai\weights | Out-Null
   Copy-Item -LiteralPath "$env:USERPROFILE\Downloads\plate_detector.pt" -Destination .\app\ai\weights\plate_detector.pt
   ```

3. Restart Uvicorn, then run the labeled evaluator on the same samples. Inspect the per-image method column for `yolo` on detected candidates, compare IoU and OCR outputs, and record the new run's environment and timings. The loader caches by path and modification time. Load/inference failures log a warning and use contours. A successful YOLO inference that returns no box yields no candidate for that image.
4. Use an unassisted upload in the driver portal to verify the annotated image and gate decision. Keep the OCR reader available when evaluating either detector.

[Windows setup](INSTALLATION.md) · [Evaluation script](../backend/scripts/evaluate_ai.py) · [Plate normalization](DATABASE_DESIGN.md)
