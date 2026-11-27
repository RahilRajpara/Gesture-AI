import json
from pathlib import Path
from typing import Any, Dict, List
import numpy as np
import torch

from ml.preprocessing.features import DYNAMIC_CLASSES, STATIC_CLASSES
from ml.training.models import DynamicGestureLSTM, StaticGestureMLP
from ml.training.train_pipeline import train_dynamic_lstm, train_static_mlp

ROOT_DIR = Path(__file__).resolve().parents[2]
CHECKPOINT_DIR = ROOT_DIR / "ml" / "checkpoints"
EXPORT_DIR = ROOT_DIR / "ml" / "export"


def get_evaluation_metrics() -> Dict[str, Any]:
    report_path = EXPORT_DIR / "evaluation_report.json"
    if not report_path.exists():
        return {
            "available": False,
            "modelType": "PyTorch StaticGestureMLP + DynamicGestureLSTM",
            "trainedAt": None,
            "datasetSamples": 0,
            "numClasses": 0,
            "classes": [],
            "accuracy": None,
            "precision": None,
            "recall": None,
            "f1Score": None,
            "confusionMatrix": None,
            "note": "Model has not been trained yet. POST /api/models/train to train and evaluate.",
        }
    return json.loads(report_path.read_text(encoding="utf-8"))


def run_training(epochs_static: int = 35, epochs_dynamic: int = 30) -> Dict[str, Any]:
    static_report = train_static_mlp(epochs=epochs_static)
    dynamic_report = train_dynamic_lstm(epochs=epochs_dynamic)
    return {
        "status": "trained",
        "static": static_report,
        "dynamic": dynamic_report,
    }


def predict_static(features: List[float]) -> Dict[str, Any]:
    ckpt_path = CHECKPOINT_DIR / "static_gesture_mlp.pt"
    if not ckpt_path.exists():
        return {
            "available": False,
            "gesture": "NONE",
            "confidence": 0.0,
            "detail": "Static MLP checkpoint not found.",
        }

    ckpt = torch.load(ckpt_path, map_location="cpu", weights_only=False)
    model = StaticGestureMLP(input_dim=83, num_classes=len(STATIC_CLASSES))
    model.load_state_dict(ckpt["state_dict"])
    model.eval()

    mean = np.asarray(ckpt["scaler_mean"], dtype=np.float32)
    scale = np.asarray(ckpt["scaler_scale"], dtype=np.float32)
    x = (np.asarray(features, dtype=np.float32) - mean) / np.where(scale == 0, 1.0, scale)

    with torch.no_grad():
        logits = model(torch.from_numpy(x).unsqueeze(0))
        probs = torch.softmax(logits, dim=1).squeeze(0).numpy()

    idx = int(np.argmax(probs))
    return {
        "available": True,
        "gesture": ckpt["classes"][idx],
        "confidence": float(probs[idx]),
    }


def predict_dynamic(sequence: List[List[float]]) -> Dict[str, Any]:
    ckpt_path = CHECKPOINT_DIR / "dynamic_gesture_lstm.pt"
    if not ckpt_path.exists():
        return {
            "available": False,
            "gesture": "NONE",
            "confidence": 0.0,
            "detail": "Dynamic LSTM checkpoint not found.",
        }

    ckpt = torch.load(ckpt_path, map_location="cpu", weights_only=False)
    model = DynamicGestureLSTM(input_dim=4, hidden_dim=64, num_classes=len(DYNAMIC_CLASSES))
    model.load_state_dict(ckpt["state_dict"])
    model.eval()

    x = torch.tensor(sequence, dtype=torch.float32).unsqueeze(0)
    with torch.no_grad():
        logits = model(x)
        probs = torch.softmax(logits, dim=1).squeeze(0).numpy()

    idx = int(np.argmax(probs))
    return {
        "available": True,
        "gesture": ckpt["classes"][idx],
        "confidence": float(probs[idx]),
    }
