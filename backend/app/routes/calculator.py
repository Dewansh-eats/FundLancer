from fastapi import APIRouter, Depends, HTTPException
from pydantic_settings import BaseSettings
from typing import Tuple, Dict, Any
import joblib
import numpy as np
import pandas as pd
from ..schemas.calculator import PricingInput, PricingResult, MoneyQuote
# если у вас есть auth зависимость:
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models.user import User
from app.crud import pricing_calculation_snapshot as crud_snap
from app.core.security import get_current_user

router = APIRouter(prefix="/pricing", tags=["pricing"])

# -------- settings --------
class Settings(BaseSettings):
    MODEL_INR_BUNDLE: str = "./models/pipe_czk_v1.joblib"
    VAT_RATE: float = 0.21
    RATE_MIN: float = 300
    RATE_MAX: float = 3000

settings = Settings()

# -------- model load at startup --------
import logging
PIPE = None
COLS = None
_BUNDLE_ERR = None
try:
    bundle = joblib.load(settings.MODEL_INR_BUNDLE)
    PIPE = bundle["pipeline"]
    COLS = bundle["feature_cols"]
except Exception as e:
    _BUNDLE_ERR = str(e)
    logging.getLogger(__name__).warning(
        "Pricing model bundle could not be loaded from %s: %s",
        settings.MODEL_CZK_BUNDLE,
        _BUNDLE_ERR,
    )

# -------- calibration tables  --------
DOMAIN_CAL: Dict[str, float] = {
    "Web Development": 1.00,
    "Data Analysis":    0.95,
    "Graphic Design":   0.90,
    "Content Writing":  0.88,
    "Digital Marketing":0.94,
}
MARKET_BASE: Dict[str, Tuple[float, float]] = {
    "newbie": (300, 450),
    "mid":    (500, 700),
    "senior": (800, 1500),
}
DOMAIN_MARKET_CAL: Dict[str, float] = {
    "Web Development": 1.00,
    "Data Analysis":    0.95,
    "Graphic Design":   0.92,
    "Content Writing":  0.90,
    "Digital Marketing":0.95,
}

def clamp(x: float, lo: float, hi: float) -> float:
    return float(max(lo, min(hi, x)))

def domain_calibrate(rate_inr: float, domain: str) -> float:
    return rate_inr * DOMAIN_CAL.get(domain, 1.0)

def market_band(domain: str, seniority: str) -> Tuple[float,float]:
    lo, hi = MARKET_BASE[seniority]
    m = DOMAIN_MARKET_CAL.get(domain, 1.0)
    return (lo*m, hi*m)

def infer_seniority(exp_years: float, projects: int, is_new: int) -> str:
    if is_new == 1 or exp_years < 1.5 or projects < 15:
        return "newbie"
    if exp_years >= 6 or projects >= 120:
        return "senior"
    return "mid"

def calibrate_by_seniority(rate_inr: float, seniority: str) -> float:
    if seniority == "newbie":
        return rate_inr * 0.85
    if seniority == "senior":
        return rate_inr * 1.00
    return rate_inr * 0.95

def compute_variants_inr(rate_net: float, hours: float, margin: float=1.25, months:int=1, vat:float|None=None) -> MoneyQuote:
    total_net   = rate_net * hours * margin
    fixed_net   = total_net
    retain_net  = rate_net * (hours / max(months,1)) * margin
    res = {
        "rate_net_inr": round(rate_net, 2),
        "hourly_total_net_inr": round(total_net, 2),
        "fixed_total_net_inr": round(fixed_net, 2),
        "retainer_monthly_net_inr": round(retain_net, 2),
    }
    if vat is not None:
        res.update({
            "rate_gross_inr": round(rate_net*(1+vat), 2),
            "hourly_total_gross_inr": round(total_net*(1+vat), 2),
            "fixed_total_gross_inr": round(fixed_net*(1+vat), 2),
            "retainer_monthly_gross_inr": round(retain_net*(1+vat), 2),
        })
    return MoneyQuote(**res)

def quote_with_market(payload: PricingInput) -> PricingResult:
    if PIPE is None or COLS is None:
        raise HTTPException(
            status_code=503,
            detail=f"Pricing model not available. Ensure bundle at {settings.MODEL_CZK_BUNDLE}. Error: {_BUNDLE_ERR}",
        )
    # 1) predict
    row = pd.DataFrame([{k: getattr(payload, k) for k in COLS}], columns=COLS)
    try:
        rate_raw = float(PIPE.predict(row)[0])
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Prediction error: {e}")

    # 2) calibrations
    domain = payload.Domain
    seniority = infer_seniority(payload.Experience_Years, payload.Projects_Completed, payload.Is_New)
    rate_cal = domain_calibrate(rate_raw, domain)
    rate_cal = calibrate_by_seniority(rate_cal, seniority)
    rate_cal = clamp(rate_cal, settings.RATE_MIN, settings.RATE_MAX)

    # 3) market band
    m_lo, m_hi = market_band(domain, seniority)

    # 4) clamp median into market band softly
    r_med_raw = rate_cal
    if r_med_raw > m_hi:
        r_med = m_hi
        position = "above→clamped"
    elif r_med_raw < m_lo:
        r_med = m_lo
        position = "below→clamped"
    else:
        r_med = r_med_raw
        position = "within"

    # 5) monotone range
    r_min = max(0.9 * r_med, 0.95 * m_lo)
    r_max = min(1.1 * r_med, 1.05 * m_hi)
    r_min = min(r_min, r_med)
    r_max = max(r_max, r_med)
    r_min = clamp(r_min, settings.RATE_MIN, settings.RATE_MAX)
    r_med = clamp(r_med, settings.RATE_MIN, settings.RATE_MAX)
    r_max = clamp(r_max, settings.RATE_MIN, settings.RATE_MAX)

    vat = payload.vat if payload.vat is not None else settings.VAT_RATE

    quotes = {
        "min": compute_variants_inr(r_min, hours=payload.hours, margin=payload.margin, months=payload.months, vat=vat),
        "med": compute_variants_inr(r_med, hours=payload.hours, margin=payload.margin, months=payload.months, vat=vat),
        "max": compute_variants_inr(r_max, hours=payload.hours, margin=payload.margin, months=payload.months, vat=vat),
    }

    return PricingResult(
        input=payload.model_dump(),
        seniority=seniority,
        pred_hourly_net_inr_raw=round(rate_raw, 2),
        pred_hourly_net_inr_cal=round(rate_cal, 2),
        market_band_net_inr={"low": round(m_lo, 2), "high": round(m_hi, 2)},
        position_vs_market=position,
        recommended_range_net_inr={"min": round(r_min, 2), "med": round(r_med, 2), "max": round(r_max, 2)},
        quotes=quotes,
        assumptions={"hours": payload.hours, "margin": payload.margin, "months": payload.months, "vat": vat},
        model={"target": bundle.get("target", "Hourly_Rate_INR"), "features": COLS, "version": "inr_v1+cal"},
    )

@router.post("/calculate_inr", response_model=PricingResult)
async def calculate_inr(
    payload: PricingInput,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = quote_with_market(payload)
    snap = await crud_snap.create_snapshot(
        db,
        user_id=current_user.id,
        payload_json=payload.model_dump(),
        result_json=result.model_dump(),
    )
    result.snapshot_id = snap.id
    return result
