import json
from pathlib import Path
import numpy as np
import pandas as pd

from backend.main import health_check
from backend.models.schemas import (
    DatasetUploadRequest,
    DynamicPredictRequest,
    GestureSampleIn,
    StaticPredictRequest,
)
from backend.routes.dataset_routes import dataset_summary
from backend.routes.model_routes import (
    dynamic_inference,
    model_metrics,
    static_inference,
)
from ml.preprocessing.features import (
    DYNAMIC_CLASSES,
    STATIC_CLASSES,
    extract_feature_vector,
)


def test_health_endpoint():
    res = health_check()
    assert res["status"] == "ok"


def test_dataset_summary_endpoint():
    data = dataset_summary()
    assert data["bootstrap_samples"] == 1760
    assert "class_distribution" in data


def test_feature_extractor_shape():
    lm = np.zeros((21, 3), dtype=np.float32)
    lm[9] = [0.0, -0.2, 0.0]
    vec = extract_feature_vector(lm)
    assert vec.shape == (83,)


def test_model_metrics_and_static_inference():
    report = model_metrics()
    assert report["available"] is True
    assert report["numClasses"] == len(STATIC_CLASSES)
    assert report["accuracy"] is not None and report["accuracy"] > 0.8

    df = pd.read_csv(Path("ml/dataset/static_gestures_bootstrap.csv"))
    row = df.iloc[0]
    feats = [float(row[f"f_{i}"]) for i in range(83)]
    pred_json = static_inference(StaticPredictRequest(features=feats))
    assert pred_json["available"] is True
    assert pred_json["gesture"] in STATIC_CLASSES


def test_dynamic_inference():
    raw = json.loads(
        Path("ml/dataset/dynamic_sequences_bootstrap.json").read_text(encoding="utf-8")
    )
    seq = raw["sequences"][0]
    data = dynamic_inference(DynamicPredictRequest(sequence=seq))
    assert data["available"] is True
    assert data["gesture"] in DYNAMIC_CLASSES
    assert data["confidence"] > 0.5


def test_dataset_schema_validation():
    req = DatasetUploadRequest(
        samples=[
            GestureSampleIn(
                label="OPEN_PALM",
                handedness="Right",
                features=[0.0] * 83,
            )
        ]
    )
    assert len(req.samples) == 1
