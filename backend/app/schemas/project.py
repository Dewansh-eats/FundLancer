# app/schemas/project.py
from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, ConfigDict
from enum import Enum

class ProjectStatus(str, Enum):
    backlog = "backlog"
    in_progress = "in_progress"
    review = "review"
    completed = "completed"

class ProjectPriority(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"
    urgent = "urgent"

# ---- Milestones ----
class MilestoneBase(BaseModel):
    title: str
    notes: Optional[str] = None
    status: str = "backlog"
    order_index: Optional[int] = None
    due_date: Optional[datetime] = None
    completed_at: Optional[datetime] = None

class MilestoneCreate(MilestoneBase):
    pass

class MilestoneUpdate(BaseModel):
    title: Optional[str] = None
    notes: Optional[str] = None
    status: Optional[str] = None
    order_index: Optional[int] = None
    due_date: Optional[datetime] = None
    completed_at: Optional[datetime] = None

class MilestoneOut(MilestoneBase):
    id: int
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)

# ---- Projects ----
class ProjectBase(BaseModel):
    name: str
    description: Optional[str] = None
    status: ProjectStatus = ProjectStatus.backlog
    priority: ProjectPriority = ProjectPriority.medium
    budget: Optional[float] = None
    actual_cost: Optional[float] = None
    deadline: Optional[datetime] = None
    is_pinned: bool = False
    completion_percentage: float = 0
    is_paid: bool = False
    agreed_price: Optional[float] = None

class ProjectCreate(ProjectBase):
    milestones: List[MilestoneCreate] = []

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    status: Optional[ProjectStatus] = None
    priority: Optional[ProjectPriority] = None
    budget: Optional[float] = None
    actual_cost: Optional[float] = None
    deadline: Optional[datetime] = None
    is_pinned: Optional[bool] = None
    completion_percentage: Optional[float] = None
    is_paid: Optional[bool] = None
    agreed_price: Optional[float] = None

class ProjectOut(ProjectBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime
    milestones: List[MilestoneOut] = []
    model_config = ConfigDict(from_attributes=True)