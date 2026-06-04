from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, Field


class InvoiceBase(BaseModel):
    invoice_number: str
    client_name: str
    line_items: Any = Field(default_factory=list)
    total_amount: float
    currency: str
    issue_date: datetime
    due_date: datetime
    status: str = Field(pattern="^(draft|sent|paid|overdue)$")
    paid_date: Optional[datetime] = None
    project_id: Optional[int] = None


class InvoiceCreate(InvoiceBase):
    pass


class InvoiceUpdate(BaseModel):
    invoice_number: Optional[str] = None
    client_name: Optional[str] = None
    line_items: Optional[Any] = None
    total_amount: Optional[float] = None
    currency: Optional[str] = None
    issue_date: Optional[datetime] = None
    due_date: Optional[datetime] = None
    status: Optional[str] = Field(default=None, pattern="^(draft|sent|paid|overdue)$")
    paid_date: Optional[datetime] = None
    project_id: Optional[int] = None


class InvoiceOut(InvoiceBase):
    invoice_id: int
    user_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        orm_mode = True

