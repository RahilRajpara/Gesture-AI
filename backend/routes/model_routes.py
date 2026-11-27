from fastapi import APIRouter
from backend.models.schemas import (
    DynamicPredictRequest,
    StaticPredictRequest,
    TrainRequest,
)
from backend.services.ml_service import (
    get_evaluation_metrics,
    predict_dynamic,
    predict_static,
    run_training,
)

router = APIRouter(prefix="/api/models", tags=["models"])


@router.get("/metrics")
def model_metrics():
    return get_evaluation_metrics()


@router.post("/train")
def train_models(req: TrainRequest):
    return run_training(
        epochs_static=req.epochs_static,
        epochs_dynamic=req.epochs_dynamic,
    )


@router.post("/predict/static")
def static_inference(req: StaticPredictRequest):
    return predict_static(req.features)


@router.post("/predict/dynamic")
def dynamic_inference(req: DynamicPredictRequest):
    return predict_dynamic(req.sequence)
