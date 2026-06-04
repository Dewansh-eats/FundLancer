from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.transaction import TransactionCreate, TransactionUpdate, TransactionOut
from app.crud.transaction import (
  create_transaction,
  list_transactions,
  get_transaction,
  update_transaction,
  delete_transaction,
)
from app.crud.project import get_my_project


router = APIRouter(prefix="/transactions", tags=["Transactions"])


@router.post("/", response_model=TransactionOut, status_code=status.HTTP_201_CREATED)
async def create_transaction_for_current_user(
  payload: TransactionCreate,
  db: AsyncSession = Depends(get_db),
  current_user: User = Depends(get_current_user),
):
  if payload.project_id is not None:
    proj = await get_my_project(db, current_user.id, payload.project_id)
    if proj is None:
      raise HTTPException(status_code=400, detail="Invalid PROJECT_ID or unauthorized access")
  return await create_transaction(db, current_user.id, payload)


@router.get("/", response_model=List[TransactionOut])
async def list_transactions_for_current_user(
  db: AsyncSession = Depends(get_db),
  current_user: User = Depends(get_current_user),
  project_id: Optional[int] = Query(None),
):
  if project_id is not None:
    proj = await get_my_project(db, current_user.id, project_id)
    if proj is None:
      raise HTTPException(status_code=400, detail="Invalid PROJECT_ID or unauthorized access")
  return await list_transactions(db, current_user.id, project_id=project_id)


@router.get("/{transaction_id}", response_model=TransactionOut)
async def get_transaction_for_current_user(
  transaction_id: int,
  db: AsyncSession = Depends(get_db),
  current_user: User = Depends(get_current_user),
):
  tx = await get_transaction(db, current_user.id, transaction_id)
  if not tx:
    raise HTTPException(status_code=404, detail="Transaction not found")
  return tx


@router.patch("/{transaction_id}", response_model=TransactionOut)
async def update_transaction_for_current_user(
  transaction_id: int,
  payload: TransactionUpdate,
  db: AsyncSession = Depends(get_db),
  current_user: User = Depends(get_current_user),
):
  if payload.project_id is not None:
    proj = await get_my_project(db, current_user.id, payload.project_id)
    if proj is None:
      raise HTTPException(status_code=400, detail="Invalid PROJECT_ID or unauthorized access")
  tx = await update_transaction(db, current_user.id, transaction_id, payload)
  if not tx:
    raise HTTPException(status_code=404, detail="Transaction not found")
  return tx


@router.delete("/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_transaction_for_current_user(
  transaction_id: int,
  db: AsyncSession = Depends(get_db),
  current_user: User = Depends(get_current_user),
):
  ok = await delete_transaction(db, current_user.id, transaction_id)
  if not ok:
    raise HTTPException(status_code=404, detail="Transaction not found")
  return None

