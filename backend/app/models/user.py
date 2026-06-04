from sqlalchemy import Column, Integer, String, Boolean, DateTime, func
from sqlalchemy.dialects.postgresql import JSONB
from app.database import Base
from sqlalchemy.orm import relationship


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    full_name = Column(String(255), nullable=True)
    hashed_password = Column(String(255), nullable=False)

    avatar_url = Column(String(512), nullable=True)
    bio = Column(String(1024), nullable=True)
    phone_number = Column(String(50), nullable=True)
    country = Column(String(100), nullable=True)
    city = Column(String(100), nullable=True)
    timezone = Column(String(64), nullable=True)

    is_active = Column(Boolean, nullable=False, server_default="true")
    is_superuser = Column(Boolean, nullable=False, server_default="false")
    role = Column(String(50), nullable=False, server_default="user")

    settings = Column(JSONB, nullable=False, server_default='{}')

    last_login = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())

    activities = relationship("Activity", back_populates="user")
    links = relationship("Link", back_populates="user")
    invoices = relationship("Invoice", back_populates="user")
    transactions = relationship("Transaction", back_populates="user")
