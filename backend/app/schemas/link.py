from pydantic import BaseModel, HttpUrl
from typing import Optional
from datetime import datetime


class LinkBase(BaseModel):
    title: str
    url: HttpUrl | str
    description: Optional[str] = None
    category: Optional[str] = None
    project_id: Optional[int] = None


class LinkCreate(LinkBase):
    pass


class LinkUpdate(BaseModel):
    title: Optional[str] = None
    url: Optional[HttpUrl | str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    project_id: Optional[int] = None


class LinkOut(LinkBase):
    link_id: int
    user_id: int
    created_at: datetime

    class Config:
        orm_mode = True

