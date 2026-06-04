# schemas/user.py
from typing import Optional, Any, Dict
from datetime import datetime
from pydantic import BaseModel, EmailStr, ConfigDict

# Base model for user schemas
class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None
    bio: Optional[str] = None
    phone_number: Optional[str] = None
    country: Optional[str] = None
    city: Optional[str] = None
    timezone: Optional[str] = None
    settings: Optional[Dict[str, Any]] = None

# Creation schema
class UserCreate(UserBase):
    password: str

# Update schema - allows partial updates
class UserUpdate(BaseModel):
    # maybe email as well:)
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None
    bio: Optional[str] = None
    phone_number: Optional[str] = None
    country: Optional[str] = None
    city: Optional[str] = None
    timezone: Optional[str] = None
    settings: Optional[Dict[str, Any]] = None
    # Optional: allow password update via /users/me when backend supports it
    password: Optional[str] = None

# Output schema for user details
class UserOut(BaseModel):
    id: int
    email: EmailStr
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None
    bio: Optional[str] = None
    phone_number: Optional[str] = None
    country: Optional[str] = None
    city: Optional[str] = None
    timezone: Optional[str] = None
    is_active: bool
    is_superuser: bool
    role: str
    settings: Dict[str, Any] = {}
    last_login: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

# LOGIN (JSON)
class UserLogin(BaseModel):
    email: EmailStr
    password: str

# Password change payload (preferred for dedicated endpoint)
class PasswordChange(BaseModel):
    current_password: str
    new_password: str