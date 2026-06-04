from pydantic import BaseModel
from typing import Optional
from datetime import datetime, date

class ActivityBase(BaseModel):
    project_id: Optional[int] = None
    description: str
    hours_logged: float
    activity_date: date
    category: Optional[str] = None
    is_billable: bool = False

class ActivityCreate(ActivityBase):
    pass

class ActivityUpdate(BaseModel):
    description: Optional[str] = None
    hours_logged: Optional[float] = None
    activity_date: Optional[date] = None
    category: Optional[str] = None
    is_billable: Optional[bool] = None
    project_id: Optional[int] = None

class ActivityOut(ActivityBase):
    activity_id: int
    user_id: int
    created_at: datetime

    class Config:
        from_attributes = True  # replaces orm_mode=True