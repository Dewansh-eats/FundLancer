from datetime import datetime
from typing import Optional, Literal
from pydantic import BaseModel, Field


class TransactionBase(BaseModel):
  type: Literal["revenue", "expense"]
  amount: float
  currency: str
  description: Optional[str] = None
  transaction_date: datetime
  category: Optional[str] = None
  project_id: Optional[int] = None


class TransactionCreate(TransactionBase):
  pass


class TransactionUpdate(BaseModel):
  type: Optional[Literal["revenue", "expense"]] = None
  amount: Optional[float] = None
  currency: Optional[str] = None
  description: Optional[str] = None
  transaction_date: Optional[datetime] = None
  category: Optional[str] = None
  project_id: Optional[int] = None


class TransactionOut(TransactionBase):
  transaction_id: int
  user_id: int
  created_at: datetime
  updated_at: datetime

  class Config:
    orm_mode = True

