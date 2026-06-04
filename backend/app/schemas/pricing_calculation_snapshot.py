from datetime import datetime
from typing import Any, Dict

from pydantic import BaseModel, ConfigDict


class PricingCalculationSnapshotCreate(BaseModel):
    payload_json: Dict[str, Any]
    result_json: Dict[str, Any]


class PricingCalculationSnapshotOut(BaseModel):
    id: int
    user_id: int
    payload_json: Dict[str, Any]
    result_json: Dict[str, Any]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PricingCalculationSnapshotUpdateTitle(BaseModel):
    title: str
