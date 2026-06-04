# app/models/project.py
from __future__ import annotations

from datetime import datetime
import enum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import ForeignKey, String, Text, Boolean, DateTime, Numeric, Enum
from sqlalchemy.sql import func

from app.database import Base

# --- enums ---
class ProjectStatus(str, enum.Enum):
    backlog = "backlog"
    in_progress = "in_progress"
    review = "review"
    completed = "completed"

class ProjectPriority(str, enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"
    urgent = "urgent"

class Project(Base):
    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)

    name: Mapped[str] = mapped_column(String(255))
    description: Mapped[str | None] = mapped_column(Text)

    status: Mapped[ProjectStatus] = mapped_column(Enum(ProjectStatus, name="project_status_enum"), default=ProjectStatus.backlog, nullable=False)
    priority: Mapped[ProjectPriority] = mapped_column(Enum(ProjectPriority, name="project_priority_enum"), default=ProjectPriority.medium, nullable=False)

    budget: Mapped[float | None] = mapped_column(Numeric(18, 2))
    actual_cost: Mapped[float | None] = mapped_column(Numeric(18, 2))

    deadline: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    is_pinned: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    completion_percentage: Mapped[float] = mapped_column(Numeric(5, 2), default=0, nullable=False)

    is_paid: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    agreed_price: Mapped[float | None] = mapped_column(Numeric(18, 2))

    #
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    owner = relationship("User", backref="projects")
    milestones: Mapped[list["ProjectMilestone"]] = relationship(
        "ProjectMilestone",
        back_populates="project",
        cascade="all, delete-orphan",
        order_by="ProjectMilestone.order_index",
        lazy="selectin",
    )
    activities = relationship(
        "Activity",
        back_populates="project",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    links = relationship(
        "Link",
        back_populates="project",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    invoices = relationship(
        "Invoice",
        back_populates="project",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    transactions = relationship(
        "Transaction",
        back_populates="project",
        cascade="all, delete-orphan",
        lazy="selectin",
    )

class ProjectMilestone(Base):
    __tablename__ = "project_milestones"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    project_id: Mapped[int] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)

    title: Mapped[str] = mapped_column(String(255))
    notes: Mapped[str | None] = mapped_column(Text)

    # Using string for status to allow more flexibility in future
    status: Mapped[str] = mapped_column(String(50), default="backlog", nullable=False)

    order_index: Mapped[int | None] = mapped_column(Numeric(6, 0))
    due_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    project = relationship("Project", back_populates="milestones")
