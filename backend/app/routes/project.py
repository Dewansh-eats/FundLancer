# app/routes/project.py
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.user import User
from app.schemas.project import ProjectCreate, ProjectOut, ProjectUpdate
from app.crud.project import (
    create_project, list_my_projects, get_my_project, update_my_project, delete_my_project,
)
from app.core.security import get_current_user

router = APIRouter(prefix="/projects", tags=["Projects"])



# Create a new project
@router.post("/", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
async def create_project_for_current_user(
    payload: ProjectCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await create_project(db, current_user.id, payload)

# List all projects for the current user
@router.get("/", response_model=List[ProjectOut])
async def list_all_projects_for_current_user(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    status: Optional[str] = Query(None),
    pinned: Optional[bool] = Query(None),
):
    return await list_my_projects(db, current_user.id, limit=limit, offset=offset, status=status, pinned=pinned)

# Get a specific project by ID for the current user
@router.get("/{project_id}", response_model=ProjectOut)
async def get_project_by_id_for_current_user(
    project_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = await get_my_project(db, current_user.id, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

# Update a specific project by ID for the current user
@router.patch("/{project_id}", response_model=ProjectOut)
async def update_project_by_id_for_current_user(
    project_id: int,
    payload: ProjectUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    updated = await update_my_project(db, current_user.id, project_id, payload)
    if not updated:
        raise HTTPException(status_code=404, detail="Project not found")
    return updated

# Delete a specific project by ID for the current user
@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project_by_id_for_current_user(
    project_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ok = await delete_my_project(db, current_user.id, project_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Project not found")
    return None