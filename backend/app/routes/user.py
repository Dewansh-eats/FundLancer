# app/routes/user.py
from typing import List
from fastapi import APIRouter, Depends, Query, Request, UploadFile, File, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

import shutil
from app.database import get_db
from app.models.user import User
from app.schemas import UserCreate, UserOut, UserUpdate
from app.crud.user import get_user_by_email, create_user, list_users, update_user, set_superuser
import os
from uuid import uuid4
from pathlib import Path

# Import necessary dependencies
from app.core.security import get_current_user
from app.core.deps import admin_required

# Create a router for user-related endpoints
router = APIRouter(prefix="/users", tags=["Users"])

MAX_AVATAR_SIZE = 5 * 1024 * 1024
ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp"}


# Register a new user
@router.post("/", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def register_user(payload: UserCreate, db: AsyncSession = Depends(get_db)):
    if await get_user_by_email(db, payload.email):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="User with this email already exists")
    user = await create_user(db, payload)
    return user

# Get a list of users (admin only)
@router.get("/", response_model=List[UserOut])
async def get_users(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(admin_required),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
):
    return await list_users(db, limit=limit, offset=offset)


# Get the current logging user's details
@router.get("/me", response_model=UserOut)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# Update the current user's details
@router.patch("/me", response_model=UserOut)
async def update_me(
    data: UserUpdate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user),):
    updated = await update_user(db, current_user.id, data)
    return updated


@router.post("/me/avatar", response_model=UserOut)
async def upload_avatar(
        file: UploadFile = File(...),
        db: AsyncSession = Depends(get_db),
        current_user: User = Depends(get_current_user),
):
    # 1. check file size
    file.file.seek(0, os.SEEK_END)
    file_size = file.file.tell()
    file.file.seek(0)

    if file_size > MAX_AVATAR_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File too large. Max size is 5MB"
        )

    # 2. check file type
    content_type = (file.content_type or "").lower()
    ext = os.path.splitext(file.filename or "")[1].lower()

    if not content_type.startswith("image/") or ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid image format. Allowed: PNG, JPG, WEBP"
        )

    # 3. Ensure the static/avatars directory exists

    base_dir = Path(__file__).resolve().parents[2]
    static_dir = base_dir / "static" / "avatars"
    static_dir.mkdir(parents=True, exist_ok=True)

    # Generate a unique filename
    filename = f"{current_user.id}_{uuid4().hex}{ext}"
    file_path = static_dir / filename

    # 4. Save the file
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not save file"
        )
    finally:
        file.file.close()

    # 5. Construct public path
    public_path = f"/static/avatars/{filename}"

    # 6. Update user's avatar_url in the database
    if current_user.avatar_url:
        # Delete the old avatar file if it exists
        old_avatar_path = base_dir / current_user.avatar_url.lstrip("/")
        if old_avatar_path.exists() and old_avatar_path.is_file():
            try:
                old_avatar_path.unlink()
            except Exception:
                pass  # Ignore errors during deletion

    updated_user = await update_user(db, current_user.id, UserUpdate(avatar_url=public_path))
    return updated_user


# Set a superuser by email (admin only action)
@router.patch("/superuser", response_model=UserOut)
async def set_superuser_route(
    email: str = Query(..., description="Email of the user to update"),
    is_super: bool = Query(True, description="Set to true to grant superuser rights, false to revoke"),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(admin_required),
):
    user = await get_user_by_email(db, email)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user = await set_superuser(db, user.id, is_super)
    return user
