# Egyptian ALPR in Saree’

## Upload inference and payment decisions

Real uploads use the bundled ALPR_Final_V10_E3 image pipeline. The engine loads three PyTorch checkpoints on the first real request in each API worker. The engine lock serializes calls to the shared Ultralytics predictors. It uses CUDA device 0 when available and otherwise runs on CPU.

| Checkpoint | Role | Bytes |
| --- | --- | ---: |
| `detector.pt` | Fine-tuned YOLO26n plate detector | 5,449,605 |
| `recognizer_original.pt` | Original YOLO26n character recognizer | 5,487,237 |
| `recognizer_tuned.pt` | Fine-tuned YOLO26n character recognizer | 5,484,613 |

All three weights fit below 50 MB individually. Git includes these three named files under `backend/app/ai/alpr_v10/models/`. The adjacent `config.json` records their verified SHA-256 hashes. Install `backend/requirements.txt` in the backend venv. The package export used PyTorch 2.14.1+cu130 and torchvision 0.29.1+cu130.

The adapter runs the detector on the decoded BGR source with an inference size of 640 and a detector threshold of 0.25. Saree’ returns one reading per upload, so it selects the highest-confidence detection. It saves the source-resolution crop under `storage/plate_images/` and an annotated overview under `storage/recognition_results/` before calling the character recognizers. A successful detection pass with no candidate saves an overview.

E3 runs the original recognizer on four views (original, sharpened, gamma-adjusted and wider crop), and the tuned recognizer on the original and sharpened crops. Characters pass a 0.30 detector threshold. The engine reads Arabic letters from right to left and digits from left to right. Its vote considers mean and minimum character confidence, support across models and views, and plate format.

The adapter takes the selected reading’s mean character confidence from the engine’s `recognize` result. The upload score is the lower of this value and the detector confidence. A reading must pass the engine format check (1–3 letters and 1–4 digits) and Saree’s existing completeness check (at least four normalized characters, including a letter and a digit). Registration and recognition both use `normalize_egyptian_plate()`. A complete reading at the default threshold of 0.80 proceeds to vehicle lookup and payment checks. A low score, missing plate, incomplete read or inference failure goes to manual review without an automatic debit. Processing time includes initialization on the first call and evidence writes. Development and test scans can still supply the simulation fields.

## Benchmarks supplied with the model

| Package report | Exact plate matches | Letters | Numbers | Character error rate | Mean image latency |
| --- | ---: | ---: | ---: | ---: | ---: |
| `development_accuracy.csv`, E3 | 43/50 (86.0%) | 86.0% | 100.0% | 2.652% | 137.1 ms |
| `original_test_50.csv`, E3 | 43/50 (86.0%) | 92.0% | 94.0% | 3.042% | 189.1 ms |
| `new_test_accuracy.csv`, E3 | 138/185 (74.595%) | 75.676% | 91.892% | 6.677% | 140.3 ms |

The new test report covers 185 of 200 images and 177 unique plates. Its metadata marks the transcriptions as preliminarily evaluated, without human verification or established source independence. E1 scored 141/185 on that set. The image export smoke test passed six image/mode cases. The optimized E3 tracking benchmark recorded 30.001 wall FPS over 337 frames, excluding decoding and encoding. The package records no independent smoke test of the exported video tracker. Saree’s upload endpoint uses still-image inference.

## Saree sample evaluation before and after integration

On 4 December 2026, we ran `scripts/evaluate_ai.py --labels-dir E:\detection_dataset\test\labels` from `backend/` on the same 15 bundled Saudi-named images, with no simulation. Both runs used the Windows backend venv, Python 3.13.7 and CPU inference. E3 used Ultralytics 8.4.226, torch 2.15.0 and torchvision 0.29.2.

| Measured over 15 samples | Before (contours, backend venv) | After (E3) |
| --- | ---: | ---: |
| Candidate crop saved | 8/15 (53.3%) | 15/15 (100%) |
| Correct localization at IoU ≥ 0.50 | 5/15 (33.3%) | 14/15 (93.3%) |
| Nonempty plate text | 0/15 | 12/15 (80.0%) |
| Mean confidence over all images | 0.0000 | 0.5048 |
| Eligible for automatic matching | 0/15 | 0/15 |
| Mean processing time including first initialization | 283.9 ms | 2,064.1 ms |
| Images with an inference or reader error | 8 | 0 |

The prior backend venv lacked EasyOCR. A separate, earlier CPU run with EasyOCR installed produced text on 8/15, with mean confidence 0.2414 and mean time 1,512.8 ms. The first E3 image took 17,920 ms including startup. E3 returned a reading with confidence 0.807 on `saudi_004680.jpg`, but its three normalized characters failed the existing completeness check. The sample annotations provide bounding boxes only. Exact text accuracy on these images is unknown.

## Historical OpenCV baseline — 4 December 2026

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

The sample set has Saudi-named images and box labels. The evaluator has no reference text comparison. **Exact Egyptian plate-reading accuracy remains unmeasured**, as does generalization to Egyptian toll cameras.

## Reproduce the evaluation

From `backend/` use the interpreter from the backend venv after installing requirements.txt. The first command evaluates the bundled images. The second adds IoU measurement if you have the matching annotations (replace the example path for your machine).

```powershell
.\venv\Scripts\python.exe scripts/evaluate_ai.py
.\venv\Scripts\python.exe scripts/evaluate_ai.py --samples ..\dataset\samples --labels-dir "E:\detection_dataset\test\labels"
```

Label files must share each image's stem and have one YOLO row per box (`class cx cy width height`, normalized coordinates). The script evaluates class 0, uses the best overlap if there are multiple class-0 boxes and excludes files with no class-0 plate from the IoU denominator. It prints the detector, reader, raw text, score, elapsed time and any error per image. Evaluation evidence is written in a temporary directory. For exact-read accuracy, a separate Egyptian test set with verified plate transcriptions and an exact normalized-text comparison would be needed.
