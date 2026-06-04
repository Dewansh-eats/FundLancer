# app/schemas/pricing.py
from typing import Optional, List
from decimal import Decimal
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict

# ---------- PriceItem ----------
class PriceItemBase(BaseModel):
    name: str = Field(..., max_length=255)
    unit: Optional[str] = Field(None, max_length=50)
    unit_price: Decimal = Field(..., ge=0)
    currency: str = Field("INR", max_length=10)
    tags: Optional[str] = Field(None, description="Comma-separated tags")
    active: bool = True

class PriceItemCreate(PriceItemBase):
    pass

class PriceItemUpdate(BaseModel):
    name: Optional[str] = None
    unit: Optional[str] = None
    unit_price: Optional[Decimal] = Field(None, ge=0)
    currency: Optional[str] = None
    tags: Optional[str] = None
    active: Optional[bool] = None

class PriceItemOut(PriceItemBase):
    id: int
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)

# ---------- PriceList ----------
class PriceListBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = None
    currency: str = Field("INR", max_length=10)
    is_active: bool = True

class PriceListCreate(PriceListBase):
    pass

class PriceListUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    currency: Optional[str] = None
    is_active: Optional[bool] = None

class PriceListOut(PriceListBase):
    id: int
    owner_id: int
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)

class PriceListWithItems(PriceListOut):
    items: List[PriceItemOut] = []
