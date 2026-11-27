from typing import List, Optional
from pydantic import BaseModel, Field


class LandmarkPoint(BaseModel):
    x: float
    y: float
    z: float


class GestureSampleIn(BaseModel):
    id: Optional[str] = None
    label: str
    handedness: str = "Right"
    timestamp: Optional[int] = None
    features: List[float] = Field(..., min_length=83, max_length=83)
    landmarks: Optional[List[LandmarkPoint]] = None


class DatasetUploadRequest(BaseModel):
    samples: List[GestureSampleIn]


class TrainRequest(BaseModel):
    epochs_static: int = 35
    epochs_dynamic: int = 30


class StaticPredictRequest(BaseModel):
    features: List[float] = Field(..., min_length=83, max_length=83)


class DynamicPredictRequest(BaseModel):
    sequence: List[List[float]]
