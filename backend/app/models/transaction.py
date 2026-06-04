from __future__ import annotations

from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Numeric
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class Transaction(Base):
  __tablename__ = "transactions"

  transaction_id = Column(Integer, primary_key=True, index=True)
  user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
  project_id = Column(Integer, ForeignKey("projects.id", ondelete="SET NULL"), index=True, nullable=True)

  type = Column(String(20), nullable=False)  # "revenue" | "expense"
  amount = Column(Numeric(18, 2), nullable=False)
  currency = Column(String(8), nullable=False)
  description = Column(Text, nullable=True)
  transaction_date = Column(DateTime(timezone=True), nullable=False)
  category = Column(String(64), nullable=True)

  created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
  updated_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())

  user = relationship("User", back_populates="transactions")
  project = relationship("Project", back_populates="transactions")

