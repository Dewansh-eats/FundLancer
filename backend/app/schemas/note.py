from pydantic import BaseModel, Field
from typing import Optional, Literal
from datetime import datetime

class NoteBase(BaseModel):
    title: str
    content: str
    type: Literal["note", "comment", "reminder"] = "note"
    due_date: Optional[datetime] = None
    is_pinned: bool = False
    is_secured: bool = False
    password_hash: Optional[str] = None
    project_id: Optional[int] = None

class NoteCreate(NoteBase):
    pass

class NoteUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    type: Optional[Literal["note", "comment", "reminder"]] = None
    due_date: Optional[datetime] = None
    is_pinned: Optional[bool] = None
    is_secured: Optional[bool] = None
    password_hash: Optional[str] = None
    project_id: Optional[int] = None

class NoteOut(NoteBase):
    note_id: int
    user_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        orm_mode = True