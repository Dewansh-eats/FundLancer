# app/crud/activity.py
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List, Optional
from datetime import datetime

from app.models.activity import Activity
from app.schemas.activity import ActivityCreate, ActivityUpdate

async def create_activity(db: AsyncSession, user_id: int, data: ActivityCreate) -> Activity:
    activity = Activity(
        user_id=user_id,
        project_id=data.project_id,
        activity_date=data.activity_date,
        hours_logged=data.hours_logged,
        description=data.description,
        category=data.category,
        is_billable=data.is_billable,
        created_at=datetime.utcnow()
    )
    db.add(activity)
    await db.commit()
    await db.refresh(activity)
    return activity

async def get_user_activities(db: AsyncSession, user_id: int) -> List[Activity]:
    result = await db.execute(select(Activity).where(Activity.user_id == user_id).order_by(Activity.created_at.desc()))
    return result.scalars().all()

async def update_activity(db: AsyncSession, user_id: int, activity_id: int, data: ActivityUpdate) -> Optional[Activity]:
    result = await db.execute(select(Activity).where(Activity.user_id == user_id, Activity.activity_id == activity_id))
    activity = result.scalar_one_or_none()
    if not activity:
        return None
    for field, value in data.dict(exclude_unset=True).items():
        setattr(activity, field, value)
    await db.commit()
    await db.refresh(activity)
    return activity

async def delete_activity(db: AsyncSession, user_id: int, activity_id: int) -> bool:
    result = await db.execute(select(Activity).where(Activity.user_id == user_id, Activity.activity_id == activity_id))
    activity = result.scalar_one_or_none()
    if not activity:
        return False
    await db.delete(activity)
    await db.commit()
    return True