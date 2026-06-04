from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.link import LinkCreate, LinkOut, LinkUpdate
from app.crud.link import create_link, list_links, get_link, update_link, delete_link
from app.crud.project import get_my_project


router = APIRouter(prefix="/links", tags=["Links"])


@router.post("/", response_model=LinkOut, status_code=status.HTTP_201_CREATED)
async def create_link_for_current_user(
    payload: LinkCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.project_id is not None:
        proj = await get_my_project(db, current_user.id, payload.project_id)
        if proj is None:
            raise HTTPException(status_code=400, detail="Invalid PROJECT_ID or unauthorized access")
    return await create_link(db, current_user.id, payload)


@router.get("/", response_model=List[LinkOut])
async def list_links_for_current_user(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    project_id: Optional[int] = Query(None),
):
    if project_id is not None:
        proj = await get_my_project(db, current_user.id, project_id)
        if proj is None:
            raise HTTPException(status_code=400, detail="Invalid PROJECT_ID or unauthorized access")
    return await list_links(db, current_user.id, project_id=project_id)


@router.get("/{link_id}", response_model=LinkOut)
async def get_link_for_current_user(
    link_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    link = await get_link(db, current_user.id, link_id)
    if not link:
        raise HTTPException(status_code=404, detail="Link not found")
    return link


@router.patch("/{link_id}", response_model=LinkOut)
async def update_link_for_current_user(
    link_id: int,
    payload: LinkUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.project_id is not None:
        proj = await get_my_project(db, current_user.id, payload.project_id)
        if proj is None:
            raise HTTPException(status_code=400, detail="Invalid PROJECT_ID or unauthorized access")
    link = await update_link(db, current_user.id, link_id, payload)
    if not link:
        raise HTTPException(status_code=404, detail="Link not found")
    return link


@router.delete("/{link_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_link_for_current_user(
    link_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ok = await delete_link(db, current_user.id, link_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Link not found")
    return None

