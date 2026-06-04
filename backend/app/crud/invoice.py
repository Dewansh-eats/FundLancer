from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.models.invoice import Invoice
from app.schemas.invoice import InvoiceCreate, InvoiceUpdate


async def create_invoice(db: AsyncSession, user_id: int, data: InvoiceCreate) -> Invoice:
    inv = Invoice(
        user_id=user_id,
        project_id=data.project_id,
        invoice_number=data.invoice_number,
        client_name=data.client_name,
        line_items=data.line_items,
        total_amount=data.total_amount,
        currency=data.currency,
        issue_date=data.issue_date,
        due_date=data.due_date,
        status=data.status,
        paid_date=data.paid_date,
    )
    db.add(inv)
    await db.commit()
    await db.refresh(inv)
    return inv


async def list_invoices(db: AsyncSession, user_id: int, project_id: Optional[int] = None) -> List[Invoice]:
    stmt = select(Invoice).where(Invoice.user_id == user_id).order_by(Invoice.issue_date.desc())
    if project_id is not None:
        stmt = stmt.where(Invoice.project_id == project_id)
    res = await db.execute(stmt)
    return res.scalars().all()


async def get_invoice(db: AsyncSession, user_id: int, invoice_id: int) -> Optional[Invoice]:
    res = await db.execute(select(Invoice).where(Invoice.invoice_id == invoice_id, Invoice.user_id == user_id))
    return res.scalars().first()


async def update_invoice(db: AsyncSession, user_id: int, invoice_id: int, data: InvoiceUpdate) -> Optional[Invoice]:
    inv = await get_invoice(db, user_id, invoice_id)
    if not inv:
        return None

    for k, v in data.dict(exclude_unset=True).items():
        setattr(inv, k, v)

    await db.commit()
    await db.refresh(inv)
    return inv


async def delete_invoice(db: AsyncSession, user_id: int, invoice_id: int) -> bool:
    inv = await get_invoice(db, user_id, invoice_id)
    if not inv:
        return False
    await db.delete(inv)
    await db.commit()
    return True

