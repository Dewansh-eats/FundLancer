# app/crud/note.py
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import update, delete
from typing import List, Optional
from datetime import datetime

from app.models.note import Note
from app.schemas.note import NoteCreate, NoteUpdate


# CRUD operations for Note model
async def create_note(db: AsyncSession, user_id: int, data: NoteCreate) -> Note:
    note = Note(
        user_id=user_id,
        project_id=data.project_id,
        title=data.title,
        content=data.content,
        type=data.type,
        due_date=data.due_date,
        is_pinned=data.is_pinned,
        is_secured=data.is_secured,
        password_hash=data.password_hash,
    )
    db.add(note)
    await db.commit()
    await db.refresh(note)
    return note


# Retrieve notes for a specific user
async def get_user_notes(db: AsyncSession, user_id: int) -> List[Note]:
    # Fetch notes ordered by creation date descending
    result = await db.execute(select(Note).where(Note.user_id == user_id).order_by(Note.created_at.desc()))
    return result.scalars().all()


# Update a note
async def update_note(db: AsyncSession, user_id: int, note_id: int, data: NoteUpdate) -> Optional[Note]:
    # Fetch the note to ensure it belongs to the user
    result = await db.execute(select(Note).where(Note.note_id == note_id, Note.user_id == user_id))
    note = result.scalar_one_or_none()
    if not note:
        return None

# Update fields if they are provided
    for key, value in data.dict(exclude_unset=True).items():
        if key == "password_hash" and not value:
            continue
        setattr(note, key, value)

#
    note.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(note)
    return note

# Delete a note
async def delete_note(db: AsyncSession, user_id: int, note_id: int) -> bool:
    result = await db.execute(select(Note).where(Note.note_id == note_id, Note.user_id == user_id))
    note = result.scalar_one_or_none()
    if not note:
        return False

    await db.delete(note)
    await db.commit()
    return True