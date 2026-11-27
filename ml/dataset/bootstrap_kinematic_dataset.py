import json
import math
from pathlib import Path
from typing import Dict, List, Tuple
import numpy as np
import pandas as pd

from ml.preprocessing.features import (
    DYNAMIC_CLASSES,
    STATIC_CLASSES,
    extract_feature_vector,
)

DATASET_DIR = Path(__file__).resolve().parent


def _finger_chain(
    mcp: np.ndarray,
    direction: np.ndarray,
    extended: bool,
    lengths: Tuple[float, float, float],
    curl_dir: np.ndarray,
) -> List[np.ndarray]:
    l1, l2, l3 = lengths
    if extended:
        pip = mcp + direction * l1
        dip = pip + direction * l2
        tip = dip + direction * l3
    else:
        pip = mcp + direction * (l1 * 0.55) + curl_dir * (l1 * 0.65)
        dip = pip + curl_dir * l2 * 0.8 - direction * (l2 * 0.35)
        tip = dip - direction * (l3 * 0.6) + curl_dir * (l3 * 0.2)
    return [mcp, pip, dip, tip]


def generate_synthetic_hand_landmarks(
    gesture: str, rng: np.random.Generator
) -> np.ndarray:
    """
    Generates an anatomically-plausible (21, 3) hand skeleton for a given static gesture
    with realistic jitter, scale, and palm tilt variations.
    """
    wrist = np.array([0.5, 0.72, 0.0], dtype=np.float32)
    palm_len = float(rng.uniform(0.16, 0.23))
    tilt = float(rng.uniform(-0.35, 0.35))

    up = np.array([math.sin(tilt), -math.cos(tilt), 0.0], dtype=np.float32)
    right = np.array([math.cos(tilt), math.sin(tilt), 0.0], dtype=np.float32)
    palm_normal = np.array([0.0, 0.0, -1.0], dtype=np.float32)

    index_mcp = wrist + up * (palm_len * 0.95) - right * (palm_len * 0.32)
    middle_mcp = wrist + up * palm_len
    ring_mcp = wrist + up * (palm_len * 0.95) + right * (palm_len * 0.28)
    pinky_mcp = wrist + up * (palm_len * 0.85) + right * (palm_len * 0.52)

    flags: Dict[str, Tuple[bool, bool, bool, bool, bool]] = {
        "OPEN_PALM": (True, True, True, True, True),
        "FIST": (False, False, False, False, False),
        "PEACE": (False, True, True, False, False),
        "POINTING": (False, True, False, False, False),
        "THUMBS_UP": (True, False, False, False, False),
        "PINCH": (True, True, True, True, True),
        "THREE_FINGERS": (False, True, True, True, False),
        "FOUR_FINGERS": (False, True, True, True, True),
    }

    t_ext, i_ext, m_ext, r_ext, p_ext = flags[gesture]

    # Thumb chain
    cmc = wrist + up * (palm_len * 0.25) - right * (palm_len * 0.26)
    thumb_mcp = cmc + (up * 0.5 - right * 0.6) * (palm_len * 0.38)
    if gesture == "THUMBS_UP":
        thumb_dir = np.array([0.0, -1.0, 0.0], dtype=np.float32)
        thumb_ip = thumb_mcp + thumb_dir * (palm_len * 0.32)
        thumb_tip = thumb_ip + thumb_dir * (palm_len * 0.32)
    elif t_ext:
        thumb_dir = up * 0.55 - right * 0.75
        thumb_dir /= np.linalg.norm(thumb_dir)
        thumb_ip = thumb_mcp + thumb_dir * (palm_len * 0.3)
        thumb_tip = thumb_ip + thumb_dir * (palm_len * 0.3)
    else:
        thumb_ip = thumb_mcp + right * (palm_len * 0.28) + palm_normal * 0.02
        thumb_tip = thumb_ip + right * (palm_len * 0.22) + palm_normal * 0.02

    spread = 0.14 if gesture in ("OPEN_PALM", "PEACE") else 0.05
    idx_chain = _finger_chain(
        index_mcp,
        (up - right * spread) / np.linalg.norm(up - right * spread),
        i_ext,
        (palm_len * 0.42, palm_len * 0.28, palm_len * 0.22),
        palm_normal,
    )
    mid_chain = _finger_chain(
        middle_mcp,
        up,
        m_ext,
        (palm_len * 0.46, palm_len * 0.31, palm_len * 0.24),
        palm_normal,
    )
    ring_chain = _finger_chain(
        ring_mcp,
        (up + right * spread) / np.linalg.norm(up + right * spread),
        r_ext,
        (palm_len * 0.42, palm_len * 0.28, palm_len * 0.22),
        palm_normal,
    )
    pinky_chain = _finger_chain(
        pinky_mcp,
        (up + right * spread * 1.6) / np.linalg.norm(up + right * spread * 1.6),
        p_ext,
        (palm_len * 0.34, palm_len * 0.22, palm_len * 0.18),
        palm_normal,
    )

    if gesture == "PINCH":
        # Bring thumb_tip and index_tip together
        meet = (thumb_tip + idx_chain[3]) * 0.5 + right * 0.02
        thumb_tip = meet + rng.normal(0, 0.005, size=3).astype(np.float32)
        idx_chain[3] = meet + rng.normal(0, 0.005, size=3).astype(np.float32)
        idx_chain[2] = (idx_chain[1] + idx_chain[3]) * 0.5

    pts = np.stack(
        [
            wrist,
            cmc,
            thumb_mcp,
            thumb_ip,
            thumb_tip,
            *idx_chain,
            *mid_chain,
            *ring_chain,
            *pinky_chain,
        ],
        axis=0,
    ).astype(np.float32)

    pts += rng.normal(0.0, 0.0045, size=pts.shape).astype(np.float32)
    return pts


def build_static_dataset(samples_per_class: int = 220, seed: int = 42) -> Path:
    rng = np.random.default_rng(seed)
    rows = []
    for label in STATIC_CLASSES:
        for _ in range(samples_per_class):
            lm = generate_synthetic_hand_landmarks(label, rng)
            feat = extract_feature_vector(lm)
            row = {"label": label, "source": "kinematic_bootstrap"}
            for i, v in enumerate(feat):
                row[f"f_{i}"] = float(v)
            rows.append(row)

    df = pd.DataFrame(rows)
    out_path = DATASET_DIR / "static_gestures_bootstrap.csv"
    df.to_csv(out_path, index=False)
    return out_path


def build_dynamic_dataset(
    sequences_per_class: int = 160, seq_len: int = 20, seed: int = 42
) -> Path:
    rng = np.random.default_rng(seed)
    sequences = []
    labels = []

    for label in DYNAMIC_CLASSES:
        for _ in range(sequences_per_class):
            t = np.linspace(0.0, 1.0, seq_len, dtype=np.float32)
            noise = rng.normal(0.0, 0.03, size=(seq_len, 4)).astype(np.float32)
            seq = np.zeros((seq_len, 4), dtype=np.float32)  # [vx, vy, d_angle, speed]

            mag = float(rng.uniform(0.7, 1.35))
            if label == "SWIPE_LEFT":
                seq[:, 0] = -mag * np.sin(t * math.pi)
                seq[:, 1] = rng.normal(0.0, 0.08, size=seq_len)
            elif label == "SWIPE_RIGHT":
                seq[:, 0] = mag * np.sin(t * math.pi)
                seq[:, 1] = rng.normal(0.0, 0.08, size=seq_len)
            elif label == "SWIPE_UP":
                seq[:, 1] = -mag * np.sin(t * math.pi)
                seq[:, 0] = rng.normal(0.0, 0.08, size=seq_len)
            elif label == "SWIPE_DOWN":
                seq[:, 1] = mag * np.sin(t * math.pi)
                seq[:, 0] = rng.normal(0.0, 0.08, size=seq_len)
            elif label == "CIRCULAR_MOTION":
                phase = float(rng.uniform(0, 2 * math.pi))
                direction = float(rng.choice([-1.0, 1.0]))
                seq[:, 0] = mag * 0.8 * np.cos(t * 2 * math.pi * direction + phase)
                seq[:, 1] = mag * 0.8 * np.sin(t * 2 * math.pi * direction + phase)
            elif label == "HAND_ROTATION":
                direction = float(rng.choice([-1.0, 1.0]))
                seq[:, 2] = direction * mag * 1.4 * np.sin(t * math.pi)

            seq[:, 3] = np.sqrt(seq[:, 0] ** 2 + seq[:, 1] ** 2)
            seq += noise
            sequences.append(seq.tolist())
            labels.append(label)

    out_path = DATASET_DIR / "dynamic_sequences_bootstrap.json"
    out_path.write_text(
        json.dumps(
            {
                "source": "kinematic_bootstrap",
                "seq_len": seq_len,
                "num_features": 4,
                "classes": DYNAMIC_CLASSES,
                "sequences": sequences,
                "labels": labels,
            }
        ),
        encoding="utf-8",
    )
    return out_path


if __name__ == "__main__":
    p1 = build_static_dataset()
    p2 = build_dynamic_dataset()
    print(f"Generated static dataset: {p1}")
    print(f"Generated dynamic dataset: {p2}")
