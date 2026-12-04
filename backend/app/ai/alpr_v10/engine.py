
from __future__ import annotations

import cv2
import torch
import numpy as np

from pathlib import Path
from threading import RLock
from ultralytics import YOLO

BASE_DIR = Path(__file__).resolve().parent

DEVICE = 0 if torch.cuda.is_available() else "cpu"

# E3 is the DEFAULT pipeline.
SELECTED = "E3_Dual_Model_Voting"

detector = YOLO(
    str(BASE_DIR / "models/detector.pt")
)

recognizers = {

    "original": YOLO(
        str(BASE_DIR / "models/recognizer_original.pt")
    ),

    "tuned": YOLO(
        str(BASE_DIR / "models/recognizer_tuned.pt")
    )
}

_ENGINE_LOCK = RLock()


DET_CONF = 0.25

IMG_SIZE = 640

def predict(model, image, conf):

    return model.predict(

        source=image,
        imgsz=IMG_SIZE,
        conf=conf,
        device=DEVICE,
        half=False,
        rect=True,
        verbose=False,
        save=False

    )[0]


def detect_all(image):

    result = predict(
        detector,
        image,
        DET_CONF
    )

    if result.boxes is None:

        return []

    boxes = result.boxes.xyxy.cpu().numpy()
    confs = result.boxes.conf.cpu().numpy()

    detections = [

        {
            "box": box.astype(float),
            "confidence": float(conf)
        }

        for box, conf in zip(boxes, confs)
    ]

    return sorted(
        detections,
        key=lambda d: d["confidence"],
        reverse=True
    )


PADDING = 0.03

import cv2 as cv2

import numpy as np

def gamma_correction(image, gamma):

    table = np.array([

        np.clip(
            ((i / 255.0) ** gamma) * 255,
            0,
            255
        )

        for i in range(256)

    ], dtype=np.uint8)

    return cv2.LUT(image, table)


def adaptive_gamma(image):

    gray = cv2.cvtColor(
        image,
        cv2.COLOR_BGR2GRAY
    )

    brightness = gray.mean()

    if brightness < 80:
        gamma = 0.65

    elif brightness > 190:
        gamma = 1.25

    else:
        gamma = 0.90

    return gamma_correction(
        image,
        gamma
    )


def candidate_key(candidate):

    return (
        candidate["letters"],
        candidate["numbers"]
    )


def candidate_score(candidate):

    return (

        0.75 * candidate["confidence"]

        +

        0.25 * candidate["minimum_confidence"]
    )


from collections import defaultdict as defaultdict

def choose_consensus(candidates):

    baseline = candidates[0]

    groups = defaultdict(list)

    for candidate in candidates:

        if (
            candidate["letters"]
            or candidate["numbers"]
        ):

            groups[candidate_key(candidate)].append(
                candidate
            )

    if not groups:
        return baseline

    scores = []

    for key, members in groups.items():

        mean_score = np.mean([

            candidate_score(c)

            for c in members
        ])

        unique_views = len({

            c["view"]

            for c in members
        })

        unique_models = len({

            c["model"]

            for c in members
        })

        format_bonus = (
            0.08
            if members[0]["format_valid"]
            else 0.0
        )

        score = (

            mean_score

            + 0.12 * (unique_views - 1)

            + 0.06 * (unique_models - 1)

            + format_bonus
        )

        scores.append(
            (
                score,
                key,
                members,
                unique_views,
                unique_models
            )
        )

    scores.sort(
        key=lambda item: item[0],
        reverse=True
    )

    score, key, members, views, models = scores[0]

    best = max(
        members,
        key=candidate_score
    )

    if key == candidate_key(baseline):
        return best

    # Change baseline only when alternative
    # has supporting evidence.
    support = views >= 2 or models >= 2

    confidence_ok = (

        candidate_score(best)

        >= candidate_score(baseline) - 0.10
    )

    if (
        support
        and confidence_ok
        and best["format_valid"]
    ):
        return best

    return baseline


def crop_plate(image, box, padding=PADDING):

    h, w = image.shape[:2]

    x1, y1, x2, y2 = box

    px = (x2 - x1) * padding
    py = (y2 - y1) * padding

    x1 = max(0, int(np.floor(x1 - px)))
    y1 = max(0, int(np.floor(y1 - py)))

    x2 = min(w, int(np.ceil(x2 + px)))
    y2 = min(h, int(np.ceil(y2 + py)))

    if x2 <= x1 or y2 <= y1:
        return None

    return image[y1:y2, x1:x2].copy()


ARABIC_MAP = {'7aa': 'ح', 'Taa': 'ط', 'Thaa': 'ظ', 'ain': 'ع', 'alif': 'ا', 'baa': 'ب', 'daad': 'ض', 'daal': 'د', 'faa': 'ف', 'ghayn': 'غ', 'haa': 'ه', 'jeem': 'ج', 'kaaf': 'ك', 'khaa': 'خ', 'laam': 'ل', 'meem': 'م', 'noon': 'ن', 'qaaf': 'ق', 'raa': 'ر', 'saad': 'ص', 'seen': 'س', 'sheen': 'ش', 'taa': 'ت', 'thaa': 'ث', 'waw': 'و', 'yaa': 'ي', 'zaal': 'ذ', 'zay': 'ز', '0': '0', '1': '1', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8', '9': '9'}

REC_CONF = 0.3

NORMALIZATION = {1571: 1575, 1573: 1575, 1570: 1575, 1632: 48, 1633: 49, 1634: 50, 1635: 51, 1636: 52, 1637: 53, 1638: 54, 1639: 55, 1640: 56, 1641: 57}

def normalize(value):

    return "".join(
        str(value).translate(
            NORMALIZATION
        ).split()
    )


def read_candidate(
    crop,
    model_name="original",
    view="original"
):

    empty = {

        "letters": "",
        "numbers": "",
        "confidence": 0.0,
        "minimum_confidence": 0.0,
        "format_valid": False,
        "model": model_name,
        "view": view
    }

    if crop is None or crop.size == 0:
        return empty

    result = predict(
        recognizers[model_name],
        crop,
        REC_CONF
    )

    if result.boxes is None or len(result.boxes) == 0:
        return empty

    coordinates = result.boxes.xyxy.cpu().numpy()

    classes = (
        result.boxes.cls.cpu().numpy().astype(int)
    )

    confidences = result.boxes.conf.cpu().numpy()

    letters = []
    numbers = []

    for box, cls, conf in zip(
        coordinates,
        classes,
        confidences
    ):

        label = result.names[int(cls)]

        character = ARABIC_MAP[label]

        x = float((box[0] + box[2]) / 2)

        if character.isdigit():

            numbers.append(
                (x, character)
            )

        else:

            letters.append(
                (x, character)
            )

    letters.sort(
        key=lambda x: x[0],
        reverse=True
    )

    numbers.sort(
        key=lambda x: x[0]
    )

    letters_text = normalize(
        "".join(c for _, c in letters)
    )

    numbers_text = normalize(
        "".join(c for _, c in numbers)
    )

    # Soft plate-format preference.
    # Do not automatically delete characters.
    format_valid = (

        1 <= len(letters_text) <= 3

        and

        1 <= len(numbers_text) <= 4
    )

    return {

        "letters": letters_text,

        "numbers": numbers_text,

        "confidence": float(
            np.mean(confidences)
        ),

        "minimum_confidence": float(
            np.min(confidences)
        ),

        "format_valid": format_valid,

        "model": model_name,

        "view": view
    }


def sharpen(image):

    blurred = cv2.GaussianBlur(
        image,
        (0, 0),
        1.0
    )

    return cv2.addWeighted(
        image,
        1.5,
        blurred,
        -0.5,
        0
    )


def recognize(
    image,
    box,
    experiment,
    return_candidates=False
):

    crop = crop_plate(
        image,
        box,
        PADDING
    )

    baseline = read_candidate(
        crop,
        "original",
        "original"
    )

    candidates = [baseline]

    if (
        experiment == "E1_Baseline"
        or crop is None
    ):

        if return_candidates:
            return baseline, candidates

        return baseline

    # Multi-view reading with fixed settings.

    candidates.append(

        read_candidate(
            sharpen(crop),
            "original",
            "sharpen"
        )
    )

    candidates.append(

        read_candidate(
            adaptive_gamma(crop),
            "original",
            "gamma"
        )
    )

    wider_crop = crop_plate(
        image,
        box,
        padding=0.07
    )

    candidates.append(

        read_candidate(
            wider_crop,
            "original",
            "wide_crop"
        )
    )

    # Fine-tuned recognition as a second opinion.

    if experiment == "E3_Dual_Model_Voting":

        candidates.append(

            read_candidate(
                crop,
                "tuned",
                "original"
            )
        )

        candidates.append(

            read_candidate(
                sharpen(crop),
                "tuned",
                "sharpen"
            )
        )

    final = choose_consensus(
        candidates
    )

    if return_candidates:
        return final, candidates

    return final


import torch as torch

def synchronize():

    if torch.cuda.is_available():
        torch.cuda.synchronize()


def box_iou(a, b):

    x1 = max(a[0], b[0])
    y1 = max(a[1], b[1])

    x2 = min(a[2], b[2])
    y2 = min(a[3], b[3])

    intersection = (
        max(0, x2 - x1)
        * max(0, y2 - y1)
    )

    area_a = (
        max(0, a[2] - a[0])
        * max(0, a[3] - a[1])
    )

    area_b = (
        max(0, b[2] - b[0])
        * max(0, b[3] - b[1])
    )

    return intersection / max(
        area_a + area_b - intersection,
        1e-6
    )


def propagate_box(previous, current, box):

    h, w = previous.shape

    x1, y1, x2, y2 = box.astype(int)

    x1 = max(0, min(w, x1))
    x2 = max(0, min(w, x2))

    y1 = max(0, min(h, y1))
    y2 = max(0, min(h, y2))

    if x2 <= x1 or y2 <= y1:
        return None

    mask = np.zeros_like(previous)

    mask[y1:y2, x1:x2] = 255

    points = cv2.goodFeaturesToTrack(

        previous,

        maxCorners=30,

        qualityLevel=0.01,

        minDistance=3,

        mask=mask
    )

    if points is None or len(points) < 4:
        return None

    next_points, status, error = (

        cv2.calcOpticalFlowPyrLK(

            previous,

            current,

            points,

            None,

            winSize=(15, 15),

            maxLevel=2
        )
    )

    if next_points is None or status is None:
        return None

    valid = status.reshape(-1) == 1

    if valid.sum() < 4:
        return None

    movement = (

        next_points[valid].reshape(-1, 2)

        -

        points[valid].reshape(-1, 2)
    )

    if not np.isfinite(movement).all():
        return None

    dx, dy = np.median(
        movement,
        axis=0
    )

    residual = np.linalg.norm(

        movement - np.array([dx, dy]),

        axis=1
    )

    if np.median(residual) > 3:
        return None

    if abs(dx) > 30 or abs(dy) > 30:
        return None

    new_box = box + np.array(
        [dx, dy, dx, dy]
    )

    new_box[[0, 2]] = np.clip(
        new_box[[0, 2]],
        0,
        w
    )

    new_box[[1, 3]] = np.clip(
        new_box[[1, 3]],
        0,
        h
    )

    if (
        new_box[2] <= new_box[0]
        or new_box[3] <= new_box[1]
    ):

        return None

    return new_box


import time as time

from tqdm.auto import tqdm as tqdm

def update_track(track, reading, frame_index):

    key = (
        reading["letters"],
        reading["numbers"]
    )

    if not key[0] or not key[1]:
        return

    weight = max(
        reading["confidence"],
        0.01
    )

    track["votes"][key] += weight

    track["counts"][key] += 1

    track["last_rec"] = frame_index

    ordered = sorted(

        track["votes"].items(),

        key=lambda item: item[1],

        reverse=True
    )

    best_key, best_weight = ordered[0]

    total_weight = sum(
        track["votes"].values()
    )

    track["reading"] = best_key

    track["stable"] = (

        track["counts"][best_key] >= 3

        and

        best_weight / total_weight >= 0.75
    )


def benchmark_optimized(frames):

    active = {}

    all_tracks = {}

    next_id = 1

    previous_gray = None

    previous_small = None

    records = []

    detection_calls = 0

    recognition_calls = 0

    optical_flow_frames = 0

    synchronize()

    total_start = time.perf_counter()

    for i, frame in enumerate(

        tqdm(
            frames,
            desc="Optimized video pipeline"
        )

    ):

        start = time.perf_counter()

        gray = cv2.cvtColor(
            frame,
            cv2.COLOR_BGR2GRAY
        )

        small = cv2.resize(
            gray,
            (96, 64)
        )

        scene_change = False

        if previous_small is not None:

            change = np.mean(

                cv2.absdiff(
                    small,
                    previous_small
                )

            ) / 255.0

            scene_change = change > 0.20

        if scene_change:
            active = {}

        run_detection = (

            i % 2 == 0

            or not active

            or scene_change
        )

        # Reuse boxes between detector frames.

        if not run_detection:

            updated = {}

            for track_id, track in active.items():

                new_box = propagate_box(

                    previous_gray,

                    gray,

                    track["box"]
                )

                if new_box is None:

                    run_detection = True

                    break

                updated[track_id] = new_box

            if not run_detection:

                for track_id, box in updated.items():

                    active[track_id]["box"] = box

                optical_flow_frames += 1

        if run_detection:

            detections = detect_all(frame)

            detection_calls += 1

            new_active = {}

            used = set()

            for detection in detections:

                possible = [

                    (
                        box_iou(
                            detection["box"],
                            track["box"]
                        ),

                        track_id
                    )

                    for track_id, track
                    in active.items()

                    if track_id not in used
                ]

                possible.sort(
                    reverse=True
                )

                if possible and possible[0][0] >= 0.25:

                    track_id = possible[0][1]

                    track = active[track_id]

                    used.add(track_id)

                else:

                    track_id = next_id

                    next_id += 1

                    track = {

                        "id": track_id,

                        "votes": defaultdict(float),

                        "counts": defaultdict(int),

                        "reading": ("", ""),

                        "stable": False,

                        "last_rec": -100,

                        "first_frame": i,

                        "last_frame": i
                    }

                    all_tracks[track_id] = track

                track["box"] = detection["box"]

                track["last_frame"] = i

                interval = (

                    12 if track["stable"]

                    else 2
                )

                if i - track["last_rec"] >= interval:

                    reading = recognize(

                        frame,

                        track["box"],

                        SELECTED
                    )

                    recognition_calls += 1

                    track["last_rec"] = i

                    update_track(

                        track,

                        reading,

                        i
                    )

                new_active[track_id] = track

            active = new_active

        for track in active.values():

            track["last_frame"] = i

        synchronize()

        records.append({

            "frame": i,

            "boxes": len(active),

            "has_reading": any(

                t["reading"][0]
                and t["reading"][1]

                for t in active.values()
            ),

            "stable_reading": any(

                t["stable"]

                for t in active.values()
            ),

            "detector_called": run_detection,

            "latency_ms": (

                time.perf_counter() - start

            ) * 1000
        })

        previous_gray = gray

        previous_small = small

    total_seconds = (
        time.perf_counter() - total_start
    )

    tracks = []

    for track in all_tracks.values():

        tracks.append({

            "track_id": track["id"],

            "first_frame": track["first_frame"],

            "last_frame": track["last_frame"],

            "letters": track["reading"][0],

            "numbers": track["reading"][1],

            "stable": track["stable"],

            "recognition_votes": sum(
                track["counts"].values()
            )
        })

    return (

        records,

        detection_calls,

        recognition_calls,

        total_seconds,

        optical_flow_frames,

        tracks
    )




def predict_image(image, mode="accuracy"):
    """
    Input:
        OpenCV BGR NumPy image

    Default:
        E3 Dual Model Voting

    Output:
        JSON-compatible list of detected plates
    """

    modes = {

        "accuracy": "E3_Dual_Model_Voting",

        "fast": "E1_Baseline"
    }

    if mode not in modes:

        raise ValueError(
            "Mode must be accuracy or fast."
        )

    if image is None or image.size == 0:

        raise ValueError("Invalid image.")

    results = []

    with _ENGINE_LOCK:

        detections = detect_all(image)

        for detection in detections:

            result = recognize(

                image,

                detection["box"],

                modes[mode]
            )

            letters = str(result["letters"])

            numbers = str(result["numbers"])

            item = {

                "letters": letters,

                "numbers": numbers,

                "plate_text":
                    f"{letters} {numbers}".strip(),

                "bounding_box": [

                    float(v)

                    for v in detection["box"]
                ],

                "mode": mode
            }

            confidence = detection.get(

                "conf",

                detection.get("confidence")
            )

            if confidence is not None:

                item["detection_confidence"] = (
                    float(confidence)
                )

            results.append(item)

    return results


def predict_file(path, mode="accuracy"):

    image = cv2.imread(str(path))

    if image is None:

        raise ValueError(
            f"Cannot read image: {path}"
        )

    return predict_image(image, mode)


def process_video_frames(frames, mode="accuracy"):
    """
    Original optimized tracking function.
    Expects a sequence of preloaded BGR frames.
    """

    global SELECTED

    modes = {

        "accuracy": "E3_Dual_Model_Voting",

        "fast": "E1_Baseline"
    }

    if mode not in modes:

        raise ValueError("Invalid mode.")

    with _ENGINE_LOCK:

        previous = SELECTED

        try:

            SELECTED = modes[mode]

            return benchmark_optimized(frames)

        finally:

            SELECTED = previous
