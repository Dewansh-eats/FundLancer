# app/routes/note.py
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List

from app.schemas.note import NoteCreate, NoteUpdate, NoteOut
from app.crud import note as crud_note
from app.crud.project import get_my_project
from app.core.security import get_current_user
from app.models.user import User
from app.database import get_db

router = APIRouter(prefix="/notes", tags=["Notes"])

# Create a new note for the current user
@router.post("/", response_model=NoteOut, status_code=status.HTTP_201_CREATED)
async def create_note_for_user(
    payload: NoteCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.project_id is not None:
        project = await get_my_project(db, current_user.id, payload.project_id)
        if project is None:
            raise HTTPException(status_code=400, detail="Invalid PROJECT_ID or unauthorized access")
    return await crud_note.create_note(db, current_user.id, payload)

# Get all notes for the current user
@router.get("/", response_model=List[NoteOut])
async def list_user_notes(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await crud_note.get_user_notes(db, current_user.id)

# Update a specific note for the current user
@router.patch("/{note_id}", response_model=NoteOut)
async def update_user_note(
    note_id: int,
    payload: NoteUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    note = await crud_note.update_note(db, current_user.id, note_id, payload)
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    return note

# Delete a specific note for the current user
@router.delete("/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user_note(
    note_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    success = await crud_note.delete_note(db, current_user.id, note_id)
    if not success:
        raise HTTPException(status_code=404, detail="Note not found")
    return None