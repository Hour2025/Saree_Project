from threading import RLock
from types import SimpleNamespace

from PIL import Image

from app.ai import alpr_v10
from app.ai.recognition_service import analyze_vehicle_image


def test_alpr_v10_adapter_uses_e3_scores_and_source_coordinates(tmp_path, monkeypatch):
    source = tmp_path / "vehicle.png"
    Image.new("RGB", (120, 80)).save(source)

    def detect_all(image):
        assert image.shape == (80, 120, 3)
        return [{"box": (10.4, 20.1, 69.5, 39.2), "confidence": 0.79}]

    def recognize(image, box, experiment):
        assert image.shape == (80, 120, 3)
        assert tuple(box) == (10.4, 20.1, 69.5, 39.2)
        assert experiment == "E3_Dual_Model_Voting"
        return {"letters": "أب", "numbers": "١٢٣", "confidence": 0.97, "format_valid": True}

    engine = SimpleNamespace(_ENGINE_LOCK=RLock(), detect_all=detect_all, recognize=recognize)
    monkeypatch.setattr(alpr_v10, "engine", engine, raising=False)
    result = analyze_vehicle_image(source, storage_dir=tmp_path)
    assert (result.detector_method, result.ocr_engine) == ("alpr_v10", "alpr_v10_e3")
    assert result.normalized_text == "اب123" and result.complete
    assert result.confidence == 0.79 and result.requires_review and result.error is None
    with Image.open(tmp_path / result.cropped_plate_path) as crop:
        assert crop.size == (60, 20)
    assert (tmp_path / result.result_image_path).is_file()
