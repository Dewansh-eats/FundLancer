from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List

from app.schemas.activity import ActivityCreate, ActivityOut, ActivityUpdate
from app.crud import activity as crud_activity
from app.core.security import get_current_user
from app.models.user import User
from app.database import get_db

router = APIRouter(prefix="/activities", tags=["Activities"])


@router.post("/", response_model=ActivityOut, status_code=status.HTTP_201_CREATED)
async def create_activity(
    payload: ActivityCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await crud_activity.create_activity(db, user_id=current_user.id, data=payload)


@router.get("/", response_model=List[ActivityOut])
async def list_user_activities(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await crud_activity.get_user_activities(db, user_id=current_user.id)


@router.patch("/{activity_id}", response_model=ActivityOut)
async def update_activity(
    activity_id: int,
    payload: ActivityUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    activity = await crud_activity.update_activity(db, user_id=current_user.id, activity_id=activity_id, data=payload)
    if not activity:
        raise HTTPException(status_code=404, detail="Activity not found")
    return activity


@router.delete("/{activity_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_activity(
    activity_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    success = await crud_activity.delete_activity(db, user_id=current_user.id, activity_id=activity_id)
    if not success:
        raise HTTPException(status_code=404, detail="Activity not found")
    return None