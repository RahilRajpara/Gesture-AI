import json
from pathlib import Path
from typing import Any, Dict, List
import pandas as pd
from fastapi import HTTPException

from backend.models.schemas import GestureSampleIn
from ml.preprocessing.features import STATIC_CLASSES

ROOT_DIR = Path(__file__).resolve().parents[2]
DATASET_DIR = ROOT_DIR / "ml" / "dataset"
USER_CSV_PATH = DATASET_DIR / "static_gestures_user.csv"
BOOTSTRAP_CSV_PATH = DATASET_DIR / "static_gestures_bootstrap.csv"


def append_user_samples(samples: List[GestureSampleIn]) -> Dict[str, Any]:
    DATASET_DIR.mkdir(parents=True, exist_ok=True)
    rows = []
    for s in samples:
        if s.label not in STATIC_CLASSES:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported gesture label '{s.label}'. Expected one of {STATIC_CLASSES}.",
            )
        row: Dict[str, Any] = {
            "label": s.label,
            "source": "user_recorded",
            "handedness": s.handedness,
        }
        for idx, val in enumerate(s.features):
            row[f"f_{idx}"] = float(val)
        rows.append(row)

    new_df = pd.DataFrame(rows)
    if USER_CSV_PATH.exists():
        existing = pd.read_csv(USER_CSV_PATH)
        combined = pd.concat([existing, new_df], ignore_index=True)
    else:
        combined = new_df

    combined.to_csv(USER_CSV_PATH, index=False)
    return {
        "added": len(rows),
        "total_user_samples": len(combined),
        "path": str(USER_CSV_PATH),
    }


def get_dataset_summary() -> Dict[str, Any]:
    summary: Dict[str, Any] = {
        "bootstrap_samples": 0,
        "user_samples": 0,
        "class_distribution": {},
    }
    frames = []
    if BOOTSTRAP_CSV_PATH.exists():
        b_df = pd.read_csv(BOOTSTRAP_CSV_PATH)
        summary["bootstrap_samples"] = len(b_df)
        frames.append(b_df)
    if USER_CSV_PATH.exists():
        u_df = pd.read_csv(USER_CSV_PATH)
        summary["user_samples"] = len(u_df)
        frames.append(u_df)

    if frames:
        merged = pd.concat(frames, ignore_index=True)
        summary["class_distribution"] = merged["label"].value_counts().to_dict()
    return summary
