import math
from typing import List, Tuple
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

STATIC_CLASSES: List[str] = [
    "OPEN_PALM",
    "FIST",
    "PEACE",
    "POINTING",
    "THUMBS_UP",
    "PINCH",
    "THREE_FINGERS",
    "FOUR_FINGERS",
]

DYNAMIC_CLASSES: List[str] = [
    "SWIPE_LEFT",
    "SWIPE_RIGHT",
    "SWIPE_UP",
    "SWIPE_DOWN",
    "CIRCULAR_MOTION",
    "HAND_ROTATION",
]


def _dist3d(a: np.ndarray, b: np.ndarray) -> float:
    return float(np.linalg.norm(a - b))


def _angle_at_joint(a: np.ndarray, b: np.ndarray, c: np.ndarray) -> float:
    v1 = a - b
    v2 = c - b
    m1 = float(np.linalg.norm(v1)) or 1e-6
    m2 = float(np.linalg.norm(v2)) or 1e-6
    cos_val = float(np.clip(np.dot(v1, v2) / (m1 * m2), -1.0, 1.0))
    return math.acos(cos_val) / math.pi


def extract_feature_vector(landmarks: np.ndarray) -> np.ndarray:
    """
    Converts (21, 3) landmarks into the 83-dim invariant feature vector
    matching frontend/src/gestures/featureExtractor.ts.
    """
    pts = np.asarray(landmarks, dtype=np.float32)
    wrist = pts[0]
    middle_mcp = pts[9]
    palm_size = max(_dist3d(wrist, middle_mcp), 0.04)

    norm_pts = (pts - wrist) / palm_size
    palm_orientation_deg = math.degrees(
        math.atan2(float(middle_mcp[1] - wrist[1]), float(middle_mcp[0] - wrist[0]))
    )

    joint_angles = [
        _angle_at_joint(pts[1], pts[2], pts[3]),
        _angle_at_joint(pts[2], pts[3], pts[4]),
        _angle_at_joint(pts[0], pts[5], pts[6]),
        _angle_at_joint(pts[5], pts[6], pts[7]),
        _angle_at_joint(pts[0], pts[9], pts[10]),
        _angle_at_joint(pts[9], pts[10], pts[11]),
        _angle_at_joint(pts[0], pts[13], pts[14]),
        _angle_at_joint(pts[13], pts[14], pts[15]),
        _angle_at_joint(pts[0], pts[17], pts[18]),
        _angle_at_joint(pts[17], pts[18], pts[19]),
    ]

    tip_indices = [4, 8, 12, 16, 20]
    tip_to_wrist = [_dist3d(wrist, pts[idx]) / palm_size for idx in tip_indices]
    inter_tip = [
        _dist3d(pts[4], pts[8]) / palm_size,
        _dist3d(pts[8], pts[12]) / palm_size,
        _dist3d(pts[12], pts[16]) / palm_size,
        _dist3d(pts[16], pts[20]) / palm_size,
    ]

    vec = np.concatenate(
        [
            norm_pts.flatten(),
            np.asarray(joint_angles, dtype=np.float32),
            np.asarray(tip_to_wrist, dtype=np.float32),
            np.asarray(inter_tip, dtype=np.float32),
            np.asarray([palm_orientation_deg / 180.0], dtype=np.float32),
        ]
    )
    return vec


def preprocess_and_split(
    X: np.ndarray, y: np.ndarray, seed: int = 42
) -> Tuple[
    np.ndarray,
    np.ndarray,
    np.ndarray,
    np.ndarray,
    np.ndarray,
    np.ndarray,
    StandardScaler,
]:
    """Splits dataset into 70% train / 15% val / 15% test and fits StandardScaler on train only."""
    X_train, X_temp, y_train, y_temp = train_test_split(
        X, y, test_size=0.30, random_state=seed, stratify=y
    )
    X_val, X_test, y_val, y_test = train_test_split(
        X_temp, y_temp, test_size=0.50, random_state=seed, stratify=y_temp
    )

    scaler = StandardScaler()
    X_train_s = scaler.fit_transform(X_train).astype(np.float32)
    X_val_s = scaler.transform(X_val).astype(np.float32)
    X_test_s = scaler.transform(X_test).astype(np.float32)

    return X_train_s, X_val_s, X_test_s, y_train, y_val, y_test, scaler
