"""Train the Saree plate detector on Google Colab.

Select a GPU runtime, upload this script and make the extracted detection_dataset
available at /content/detection_dataset, or mount Google Drive and pass its path.
Run these cells in the notebook:

    %pip install "ultralytics>=8.3,<9"
    !python /content/train_yolo_colab.py --dataset /content/detection_dataset

Download /content/plate_detector.pt from the Files panel, or pass --output
pointing to a mounted Drive to keep the model after Colab disconnects.
Place the file at backend/app/ai/weights/plate_detector.pt in the backend.
"""

import argparse
import shutil
from pathlib import Path
from tempfile import TemporaryDirectory


def main() -> None:
    parser = argparse.ArgumentParser(description="Train a single-class license plate detector.")
    parser.add_argument("--dataset", type=Path, default=Path("/content/detection_dataset"))
    parser.add_argument("--output", type=Path, default=Path("/content/plate_detector.pt"))
    parser.add_argument("--epochs", type=int, default=50)
    parser.add_argument("--imgsz", type=int, default=960, help="Input resolution for small plates.")
    parser.add_argument("--batch", type=int, default=8, help="Reduce if the GPU runs out of memory.")
    args = parser.parse_args()

    import torch
    import yaml
    from ultralytics import YOLO

    if not torch.cuda.is_available():
        parser.exit(1, "Enable a GPU in Colab under Runtime > Change runtime type.\n")
    root = args.dataset.expanduser().resolve()
    with (root / "data.yaml").open(encoding="utf-8") as source:
        config = yaml.safe_load(source)
    if config["names"] not in (["license_plate"], {0: "license_plate"}):
        parser.error("Expected a single class named license_plate in data.yaml.")
    for split in ("train", "val", "test"):
        images = root / config[split]
        labels = images.with_name("labels")
        if not any(images.glob("*.jpg")) or not any(labels.glob("*.txt")):
            parser.error(f"The {split} split needs JPG images in {images} and YOLO labels in {labels}.")

    # The supplied YAML has a fixed Colab path. Resolve it for this run so
    # training can also read a Drive-mounted dataset without copying its images.
    config["path"] = str(root)
    with TemporaryDirectory() as temp:
        data = Path(temp) / "data.yaml"
        data.write_text(yaml.safe_dump(config), encoding="utf-8")
        model = YOLO("yolo11n.pt")
        model.train(
            data=str(data),
            device=0,
            epochs=args.epochs,
            imgsz=args.imgsz,
            batch=args.batch,
            workers=2,
            cache=False,
            project="/content/runs",
            name="plate",
        )
        best = Path(model.trainer.best)
        args.output.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(best, args.output)
    print(f"Selected checkpoint from {best} and saved it to {args.output.resolve()}.")


if __name__ == "__main__":
    main()
