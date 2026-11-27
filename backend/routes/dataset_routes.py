from fastapi import APIRouter
from backend.models.schemas import DatasetUploadRequest
from backend.services.dataset_service import append_user_samples, get_dataset_summary

router = APIRouter(prefix="/api/datasets", tags=["datasets"])


@router.get("/summary")
def dataset_summary():
    return get_dataset_summary()


@router.post("/samples")
def upload_samples(payload: DatasetUploadRequest):
    return append_user_samples(payload.samples)
