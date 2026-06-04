from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.models.transaction import Transaction
from app.schemas.transaction import TransactionCreate, TransactionUpdate


async def create_transaction(db: AsyncSession, user_id: int, data: TransactionCreate) -> Transaction:
  tx = Transaction(
    user_id=user_id,
    project_id=data.project_id,
    type=data.type,
    amount=data.amount,
    currency=data.currency,
    description=data.description,
    transaction_date=data.transaction_date,
    category=data.category,
  )
  db.add(tx)
  await db.commit()
  await db.refresh(tx)
  return tx


async def list_transactions(db: AsyncSession, user_id: int, project_id: Optional[int] = None) -> List[Transaction]:
  stmt = select(Transaction).where(Transaction.user_id == user_id).order_by(Transaction.transaction_date.desc())
  if project_id is not None:
    stmt = stmt.where(Transaction.project_id == project_id)
  res = await db.execute(stmt)
  return res.scalars().all()


async def get_transaction(db: AsyncSession, user_id: int, transaction_id: int) -> Optional[Transaction]:
  res = await db.execute(select(Transaction).where(Transaction.transaction_id == transaction_id, Transaction.user_id == user_id))
  return res.scalars().first()


async def update_transaction(db: AsyncSession, user_id: int, transaction_id: int, data: TransactionUpdate) -> Optional[Transaction]:
  tx = await get_transaction(db, user_id, transaction_id)
  if not tx:
    return None
  for k, v in data.dict(exclude_unset=True).items():
    setattr(tx, k, v)
  await db.commit()
  await db.refresh(tx)
  return tx


async def delete_transaction(db: AsyncSession, user_id: int, transaction_id: int) -> bool:
  tx = await get_transaction(db, user_id, transaction_id)
  if not tx:
    return False
  await db.delete(tx)
  await db.commit()
  return True

