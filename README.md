# GestureFlow AI

**AI-Powered Real-Time Hand Gesture Interactive Experience**

> *Your Hands. Your Imagination. Your Reality.*

GestureFlow AI is a real-time browser-based Computer Vision and 3D WebGL interactive experience controlled entirely by human hand gestures. It combines **MediaPipe Hand Landmarker** running client-side via WebRTC with **Three.js / React Three Fiber / custom GLSL shaders** and a **Python / FastAPI + PyTorch** machine learning pipeline for custom static (`StaticGestureMLP`) and dynamic (`DynamicGestureLSTM`) gesture training, evaluation, and inference.

---

## Architecture Overview

- **`frontend/`** — React 18, Vite, TypeScript, Tailwind CSS v4, Framer Motion, Three.js / React Three Fiber / Drei, MediaPipe Tasks Vision (`@mediapipe/tasks-vision`).
  - Client-side webcam processing via `getUserMedia` + `requestAnimationFrame` (no continuous frame streaming to backend).
  - Modular separation across `src/vision/`, `src/gestures/`, `src/effects/`, `src/hooks/`, `src/pages/`, `src/components/`, `src/services/`, `src/types/`, and `src/utils/`.
- **`backend/`** — Python FastAPI service (`routes/`, `services/`, `models/`, `tests/`) for dataset management, training orchestration, model evaluation reporting, and optional inference endpoints.
- **`ml/`** — PyTorch + NumPy + Pandas + Scikit-learn feature extraction (`preprocessing/`), kinematic bootstrap dataset (`dataset/`), MLP & LSTM training (`training/`), held-out test evaluation (`evaluation/`), checkpoints (`checkpoints/`), and browser-ready JSON weight exports (`export/` -> `frontend/public/models/`).
- **`docs/`** — System architecture (`docs/architecture/`), development checklist (`docs/development/`), and model documentation (`docs/model_documentation/`).

---

## Quick Start

### 1. Frontend (Interactive Studio, Computer Vision & 3D WebGL)

```bash
cd frontend
npm install
npm run dev
```

Open the local Vite URL (typically `http://localhost:5173`) in Chrome or Edge and allow webcam access when prompted in **Live Studio** or **Gesture Lab**.

### 2. Python ML Training & Export (Optional — Pre-exported weights already included)

From the repository root:

```bash
python -m ml.training.train_pipeline
```

This generates/loads datasets in `ml/dataset/`, trains `StaticGestureMLP` (83-dim input, 8 static classes) and `DynamicGestureLSTM` (20x4 trajectory input, 6 dynamic classes), evaluates on a 15% held-out test split, saves `.pt` checkpoints to `ml/checkpoints/`, and exports `static_gesture_mlp.json` and `evaluation_report.json` to `frontend/public/models/`.

### 3. FastAPI Backend (Optional — for dataset sync, retraining & server inference)

From the repository root:

```bash
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload --port 8000
```

### 4. Verification Commands

```bash
# Frontend TypeScript check + production build
cd frontend && npm run build

# Backend & ML test suite (from repository root)
python -m pytest backend/tests/test_ml_and_api.py -v
```

---

## Visual Experiences

1. **Particle Universe** — GPU-accelerated particle field with palm explosion, fist attraction, fingertip steering & trail, peace-sign lattice formation, and four-finger energy wave.
2. **Galaxy Simulation** — Multi-arm spiral galaxy with radiant core, rotational inertia, pinch zoom, and chromatic shifts.
3. **Fluid Simulation** — Real-time ping-pong FBO GLSL curl-advection & velocity/dye fluid simulation with fingertip injection & color mixing.
4. **Fireworks** — Multi-burst physics particle fireworks triggered by pinch and open palm gestures.
5. **3D Geometric Universe** — Interactive morphing polyhedra, torus knot, nested wireframe cube, and orbital ring.
6. **DNA Helix** — Bio-luminescent double helix with base-pair rungs and hand-driven torsion/scale.
7. **Energy Waves** — Custom GLSL vertex/fragment harmonic interference field pulsing to fingertip origin and four-finger shockwaves.
8. **Virtual Drawing Studio** — Air-drawing with index fingertip, pinch color/size selection, open-palm brush lift, fist-hold clear, and PNG export.
