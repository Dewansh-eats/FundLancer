# app/core/deps.py
from fastapi import Depends, HTTPException, status
from app.core.security import get_current_user
from app.models.user import User

# Dependency to ensure the user is authenticated and is a superuser
async def admin_required(current_user: User = Depends(get_current_user)) -> User:
    if not current_user.is_superuser:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")
    return current_user