# GestureFlow AI — System Architecture

## 1. High-Level Principles

1. **Zero-Latency Browser Computer Vision**: All webcam capture (`WebRTC getUserMedia`) and 21-point hand landmark extraction (`@mediapipe/tasks-vision` HandLandmarker) run directly inside the browser via WebAssembly/WebGL delegates. Continuous raw video frames are **never** streamed to the Python backend.
2. **Strict Layer Separation**:
   - **Vision Layer (`frontend/vision/`)**: Camera stream lifecycle, MediaPipe HandLandmarker inference, EMA landmark smoothing, FPS & latency telemetry.
   - **Gesture Recognition Layer (`frontend/gestures/`)**: Geometric feature extraction (normalized coordinates, joint angles, fingertip distances, palm orientation, velocity/acceleration), static & dynamic rule-based + MLP/LSTM model inference.
   - **Action Mapping Layer (`frontend/gestures/actionMapper.ts`)**: Debouncing, confidence thresholding, cooldown timers, temporal majority smoothing, and translating recognized gestures into abstract `VisualAction` commands.
   - **Visual Rendering Layer (`frontend/effects/`, `frontend/shaders/`)**: Pure React Three Fiber / Three.js / GLSL shaders & Canvas 2D/WebGL renderers reacting to `VisualAction` and continuous hand/finger state refs (avoiding React re-renders on every animation frame).
   - **ML & Backend Layer (`ml/`, `backend/`)**: Offline/on-demand dataset storage, PyTorch MLP (static) & LSTM (dynamic) training, scikit-learn evaluation, and lightweight JSON/ONNX weight export.

## 2. Performance & State Architecture

- Real-time tracking data (`landmarks`, `worldLandmarks`, `handedness`, `smoothedFingertips`, `activeGesture`, `visualActionState`) flows through mutable `useRef` stores / subscriptions at 30–60 FPS.
- React UI state (selected mode, panel toggles, throttled HUD readouts at ~10 Hz, analytics aggregates) is decoupled from the 60 Hz `requestAnimationFrame` / R3F `useFrame` loop so React reconciliation never bottlenecks WebGL rendering.
