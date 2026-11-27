import sys
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).resolve().parents[1]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.routes.dataset_routes import router as dataset_router
from backend.routes.model_routes import router as model_router

app = FastAPI(
    title="GestureFlow AI Backend",
    description="Dataset management, PyTorch MLP/LSTM training, and optional inference service.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(dataset_router)
app.include_router(model_router)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "gestureflow-ai-backend"}
