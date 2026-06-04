from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

class PricingInput(BaseModel):
    Domain: str
    Experience_Years: float = Field(ge=0)
    Projects_Completed: int = Field(ge=0)
    Avg_Rating: float = Field(ge=0, le=5)
    Retention_Rate: float = Field(ge=0, le=100)
    Premium_Certified: int = Field(ge=0, le=1)
    Portfolio_Pieces_Count: int = Field(ge=0)
    Learning_Hours_Per_Week: int = Field(ge=0)
    Is_New: int = Field(ge=0, le=1)

    hours: float = 40
    margin: float = 1.25
    months: int = 1
    vat: Optional[float] = None

class MoneyQuote(BaseModel):
    rate_net_inr: float
    hourly_total_net_inr: float
    fixed_total_net_inr: float
    retainer_monthly_net_inr: float
    rate_gross_inr: Optional[float] = None
    hourly_total_gross_inr: Optional[float] = None
    fixed_total_gross_inr: Optional[float] = None
    retainer_monthly_gross_inr: Optional[float] = None

class PricingResult(BaseModel):
    input: Dict[str, Any]
    seniority: str
    pred_hourly_net_inr_raw: float
    pred_hourly_net_inr_cal: float
    market_band_net_inr: Dict[str, float]
    position_vs_market: str
    recommended_range_net_inr: Dict[str, float]
    quotes: Dict[str, MoneyQuote]
    assumptions: Dict[str, Any]
    model: Dict[str, Any]
    # id снапшота, если сохраняем позже
    snapshot_id: Optional[int] = None