from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.invoice import InvoiceCreate, InvoiceOut, InvoiceUpdate
from app.crud.invoice import create_invoice, list_invoices, get_invoice, update_invoice, delete_invoice
from app.crud.project import get_my_project


router = APIRouter(prefix="/invoices", tags=["Invoices"])


@router.post("/", response_model=InvoiceOut, status_code=status.HTTP_201_CREATED)
async def create_invoice_for_current_user(
    payload: InvoiceCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.project_id is not None:
        proj = await get_my_project(db, current_user.id, payload.project_id)
        if proj is None:
            raise HTTPException(status_code=400, detail="Invalid PROJECT_ID or unauthorized access")
    return await create_invoice(db, current_user.id, payload)


@router.get("/", response_model=List[InvoiceOut])
async def list_invoices_for_current_user(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    project_id: Optional[int] = Query(None),
):
    if project_id is not None:
        proj = await get_my_project(db, current_user.id, project_id)
        if proj is None:
            raise HTTPException(status_code=400, detail="Invalid PROJECT_ID or unauthorized access")
    return await list_invoices(db, current_user.id, project_id=project_id)


@router.get("/{invoice_id}", response_model=InvoiceOut)
async def get_invoice_for_current_user(
    invoice_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    inv = await get_invoice(db, current_user.id, invoice_id)
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return inv


@router.patch("/{invoice_id}", response_model=InvoiceOut)
async def update_invoice_for_current_user(
    invoice_id: int,
    payload: InvoiceUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.project_id is not None:
        proj = await get_my_project(db, current_user.id, payload.project_id)
        if proj is None:
            raise HTTPException(status_code=400, detail="Invalid PROJECT_ID or unauthorized access")
    inv = await update_invoice(db, current_user.id, invoice_id, payload)
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return inv


@router.delete("/{invoice_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_invoice_for_current_user(
    invoice_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ok = await delete_invoice(db, current_user.id, invoice_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return None

