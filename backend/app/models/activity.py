from sqlalchemy import Column, Integer, ForeignKey, Date, Numeric, Text, String, Boolean, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class Activity(Base):
    __tablename__ = "activity"

    activity_id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)

    activity_date = Column(Date, nullable=False)
    hours_logged = Column(Numeric(5, 2), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String, nullable=True)
    is_billable = Column(Boolean, default=False)

    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="activities")
    project = relationship("Project", back_populates="activities")