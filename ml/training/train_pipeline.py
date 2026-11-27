import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List
import numpy as np
import pandas as pd
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, TensorDataset

from ml.dataset.bootstrap_kinematic_dataset import (
    build_dynamic_dataset,
    build_static_dataset,
)
from ml.evaluation.evaluate import compute_classification_metrics
from ml.preprocessing.features import (
    DYNAMIC_CLASSES,
    STATIC_CLASSES,
    preprocess_and_split,
)
from ml.training.models import DynamicGestureLSTM, StaticGestureMLP

ROOT_DIR = Path(__file__).resolve().parents[2]
ML_DIR = ROOT_DIR / "ml"
DATASET_DIR = ML_DIR / "dataset"
CHECKPOINT_DIR = ML_DIR / "checkpoints"
EXPORT_DIR = ML_DIR / "export"
FRONTEND_MODELS_DIR = ROOT_DIR / "frontend" / "public" / "models"


def _load_static_dataframe() -> pd.DataFrame:
    bootstrap_csv = DATASET_DIR / "static_gestures_bootstrap.csv"
    if not bootstrap_csv.exists():
        build_static_dataset()

    df = pd.read_csv(bootstrap_csv)

    # Merge any user-recorded samples from Gesture Lab if present
    user_csv = DATASET_DIR / "static_gestures_user.csv"
    if user_csv.exists():
        user_df = pd.read_csv(user_csv)
        if not user_df.empty:
            df = pd.concat([df, user_df], ignore_index=True)

    return df


def train_static_mlp(epochs: int = 35, batch_size: int = 64, lr: float = 1e-3) -> Dict[str, Any]:
    CHECKPOINT_DIR.mkdir(parents=True, exist_ok=True)
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)
    FRONTEND_MODELS_DIR.mkdir(parents=True, exist_ok=True)

    df = _load_static_dataframe()
    df = df[df["label"].isin(STATIC_CLASSES)].reset_index(drop=True)

    feature_cols = [c for c in df.columns if c.startswith("f_")]
    X = df[feature_cols].to_numpy(dtype=np.float32)
    label_to_idx = {lbl: idx for idx, lbl in enumerate(STATIC_CLASSES)}
    y = np.asarray([label_to_idx[lbl] for lbl in df["label"]], dtype=np.int64)

    X_train, X_val, X_test, y_train, y_val, y_test, scaler = preprocess_and_split(X, y)

    train_loader = DataLoader(
        TensorDataset(torch.from_numpy(X_train), torch.from_numpy(y_train)),
        batch_size=batch_size,
        shuffle=True,
    )

    model = StaticGestureMLP(input_dim=X.shape[1], num_classes=len(STATIC_CLASSES))
    optimizer = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=1e-4)
    criterion = nn.CrossEntropyLoss()

    best_val_loss = float("inf")
    best_state = None

    for _ in range(epochs):
        model.train()
        for xb, yb in train_loader:
            optimizer.zero_grad()
            loss = criterion(model(xb), yb)
            loss.backward()
            optimizer.step()

        model.eval()
        with torch.no_grad():
            val_logits = model(torch.from_numpy(X_val))
            val_loss = float(criterion(val_logits, torch.from_numpy(y_val)))
            if val_loss < best_val_loss:
                best_val_loss = val_loss
                best_state = {k: v.clone() for k, v in model.state_dict().items()}

    if best_state is not None:
        model.load_state_dict(best_state)

    # Evaluate on held-out test set
    model.eval()
    with torch.no_grad():
        test_logits = model(torch.from_numpy(X_test))
        y_pred = torch.argmax(test_logits, dim=1).numpy()

    metrics = compute_classification_metrics(y_test, y_pred, STATIC_CLASSES)
    trained_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")

    # Save PyTorch checkpoint
    ckpt_path = CHECKPOINT_DIR / "static_gesture_mlp.pt"
    torch.save(
        {
            "state_dict": model.state_dict(),
            "classes": STATIC_CLASSES,
            "scaler_mean": scaler.mean_.tolist(),
            "scaler_scale": scaler.scale_.tolist(),
            "metrics": metrics,
            "trained_at": trained_at,
        },
        ckpt_path,
    )

    # Export JSON weights for zero-dependency browser inference
    linear_layers = [m for m in model.net if isinstance(m, nn.Linear)]
    exported_weights: List[Dict[str, Any]] = [
        {"w": layer.weight.detach().numpy().tolist(), "b": layer.bias.detach().numpy().tolist()}
        for layer in linear_layers
    ]

    user_count = int((df.get("source", pd.Series([])) == "user_recorded").sum())
    dataset_note = (
        f"Trained on {len(df)} total samples ({len(df) - user_count} kinematic bootstrap + "
        f"{user_count} user-recorded samples). Metrics evaluated on held-out 15% test split."
    )

    export_payload = {
        "model_type": "PyTorch StaticGestureMLP (83 -> 128 -> 64 -> 8)",
        "classes": STATIC_CLASSES,
        "scaler_mean": scaler.mean_.tolist(),
        "scaler_scale": scaler.scale_.tolist(),
        "weights": exported_weights,
        "metrics": {
            **metrics,
            "dataset_samples": len(df),
            "test_samples": len(y_test),
            "trained_at": trained_at,
        },
    }

    (EXPORT_DIR / "static_gesture_mlp.json").write_text(
        json.dumps(export_payload), encoding="utf-8"
    )
    (FRONTEND_MODELS_DIR / "static_gesture_mlp.json").write_text(
        json.dumps(export_payload), encoding="utf-8"
    )

    eval_report = {
        "available": True,
        "modelType": "PyTorch StaticGestureMLP (83-dim landmarks/kinematics)",
        "trainedAt": trained_at,
        "datasetSamples": len(df),
        "numClasses": len(STATIC_CLASSES),
        "classes": STATIC_CLASSES,
        "accuracy": metrics["accuracy"],
        "precision": metrics["precision"],
        "recall": metrics["recall"],
        "f1Score": metrics["f1_score"],
        "confusionMatrix": metrics["confusion_matrix"],
        "note": dataset_note,
    }
    (EXPORT_DIR / "evaluation_report.json").write_text(
        json.dumps(eval_report, indent=2), encoding="utf-8"
    )
    (FRONTEND_MODELS_DIR / "evaluation_report.json").write_text(
        json.dumps(eval_report, indent=2), encoding="utf-8"
    )

    return eval_report


def train_dynamic_lstm(epochs: int = 30, batch_size: int = 32, lr: float = 1e-3) -> Dict[str, Any]:
    CHECKPOINT_DIR.mkdir(parents=True, exist_ok=True)
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)

    dyn_path = DATASET_DIR / "dynamic_sequences_bootstrap.json"
    if not dyn_path.exists():
        build_dynamic_dataset()

    raw = json.loads(dyn_path.read_text(encoding="utf-8"))
    X = np.asarray(raw["sequences"], dtype=np.float32)
    label_to_idx = {lbl: idx for idx, lbl in enumerate(DYNAMIC_CLASSES)}
    y = np.asarray([label_to_idx[lbl] for lbl in raw["labels"]], dtype=np.int64)

    from sklearn.model_selection import train_test_split

    X_train, X_temp, y_train, y_temp = train_test_split(
        X, y, test_size=0.30, random_state=42, stratify=y
    )
    X_val, X_test, y_val, y_test = train_test_split(
        X_temp, y_temp, test_size=0.50, random_state=42, stratify=y_temp
    )

    train_loader = DataLoader(
        TensorDataset(torch.from_numpy(X_train), torch.from_numpy(y_train)),
        batch_size=batch_size,
        shuffle=True,
    )

    model = DynamicGestureLSTM(input_dim=4, hidden_dim=64, num_classes=len(DYNAMIC_CLASSES))
    optimizer = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=1e-4)
    criterion = nn.CrossEntropyLoss()

    best_val_loss = float("inf")
    best_state = None
    for _ in range(epochs):
        model.train()
        for xb, yb in train_loader:
            optimizer.zero_grad()
            loss = criterion(model(xb), yb)
            loss.backward()
            optimizer.step()

        model.eval()
        with torch.no_grad():
            v_loss = float(criterion(model(torch.from_numpy(X_val)), torch.from_numpy(y_val)))
            if v_loss < best_val_loss:
                best_val_loss = v_loss
                best_state = {k: v.clone() for k, v in model.state_dict().items()}

    if best_state is not None:
        model.load_state_dict(best_state)

    model.eval()
    with torch.no_grad():
        y_pred = torch.argmax(model(torch.from_numpy(X_test)), dim=1).numpy()

    metrics = compute_classification_metrics(y_test, y_pred, DYNAMIC_CLASSES)
    trained_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")

    torch.save(
        {
            "state_dict": model.state_dict(),
            "classes": DYNAMIC_CLASSES,
            "metrics": metrics,
            "trained_at": trained_at,
        },
        CHECKPOINT_DIR / "dynamic_gesture_lstm.pt",
    )

    report = {
        "model_type": "PyTorch DynamicGestureLSTM (2-layer LSTM, hidden=64)",
        "trained_at": trained_at,
        "dataset_samples": len(X),
        "classes": DYNAMIC_CLASSES,
        **metrics,
    }
    (EXPORT_DIR / "dynamic_evaluation_report.json").write_text(
        json.dumps(report, indent=2), encoding="utf-8"
    )
    return report


if __name__ == "__main__":
    static_rep = train_static_mlp()
    dynamic_rep = train_dynamic_lstm()
    print("Static MLP Evaluation:", json.dumps(static_rep, indent=2))
    print("Dynamic LSTM Evaluation:", json.dumps(dynamic_rep, indent=2))
