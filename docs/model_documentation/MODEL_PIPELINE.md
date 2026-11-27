# GestureFlow AI — ML Pipeline & Model Documentation

## 1. Feature Extraction (`ml/preprocessing/features.py` & `frontend/src/gestures/featureExtractor.ts`)

Both the browser TypeScript engine and Python ML pipeline extract an identical **83-dimensional** invariant feature vector from MediaPipe's 21 3D hand landmarks:
- **63 values**: Wrist-centered, palm-size-normalized `(x, y, z)` coordinates for landmarks `0..20`.
- **10 values**: Cosine joint angles at MCP/PIP/IP joints across all 5 digits (normalized to `[0, 1]`).
- **5 values**: Normalized fingertip-to-wrist distances (`[4, 8, 12, 16, 20]`).
- **4 values**: Normalized adjacent fingertip spread distances (`4-8`, `8-12`, `12-16`, `16-20`).
- **1 value**: Normalized palm orientation angle (`[-1, 1]`).

## 2. Models

### Static Gesture Classifier (`StaticGestureMLP`)
- Architecture: `83 -> Linear(128) -> ReLU -> Dropout(0.15) -> Linear(64) -> ReLU -> Linear(8)`
- Classes (8): `OPEN_PALM`, `FIST`, `PEACE`, `POINTING`, `THUMBS_UP`, `PINCH`, `THREE_FINGERS`, `FOUR_FINGERS`
- Preprocessing: `StandardScaler` fit strictly on the 70% training split (15% validation, 15% test).
- Export: Saved as PyTorch checkpoint (`ml/checkpoints/static_gesture_mlp.pt`) and serialized JSON weights (`frontend/public/models/static_gesture_mlp.json`) for zero-latency browser inference.

### Dynamic Gesture Classifier (`DynamicGestureLSTM`)
- Architecture: 2-layer PyTorch LSTM (`input_dim=4`, `hidden_dim=64`, `dropout=0.15`) -> MLP classification head (`64 -> 32 -> 6`).
- Sequence input: Rolling 20-frame window of `[vx, vy, d_angle, speed]`.
- Classes (6): `SWIPE_LEFT`, `SWIPE_RIGHT`, `SWIPE_UP`, `SWIPE_DOWN`, `CIRCULAR_MOTION`, `HAND_ROTATION`.

## 3. Dataset Provenance & Transparency

- **Kinematic Bootstrap Dataset** (`ml/dataset/bootstrap_kinematic_dataset.py`): Synthesizes anatomically-constrained 21-landmark skeletons and temporal trajectories so the pipeline can be trained, evaluated, and verified out-of-the-box.
- **User-Recorded Dataset**: Users can capture real webcam hand samples in **Gesture Lab**, export CSV/JSON, or upload directly to FastAPI (`POST /api/datasets/samples`), which appends to `ml/dataset/static_gestures_user.csv` and merges into retraining.
- **Rule-Based Fallback**: If exported ML weights are unavailable or disabled in Settings, the browser runs deterministic geometric kinematic rules seamlessly.
