# app/routes/pricing.py
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, Query, Path
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.user import User
from app.core.security import get_current_user
from app.schemas.pricing import (
    PriceListCreate, PriceListUpdate, PriceListOut, PriceListWithItems,
    PriceItemCreate, PriceItemUpdate, PriceItemOut
)
from app.crud.pricing import (
    create_price_list, list_price_lists, get_price_list, update_price_list, delete_price_list,
    add_price_item, list_price_items, update_price_item, delete_price_item, get_price_item
)

router = APIRouter(prefix="/pricing", tags=["Pricing"])

# ----- PriceList -----
@router.post("/lists", response_model=PriceListOut, status_code=status.HTTP_201_CREATED)
async def create_list(
    payload: PriceListCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await create_price_list(db, current_user.id, payload)

# GET price lists
@router.get("/lists", response_model=List[PriceListOut])
async def my_lists(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await list_price_lists(db, current_user.id, limit=limit, offset=offset)

# GET a specific price list
@router.get("/lists/{list_id}", response_model=PriceListWithItems)
async def get_list(
    list_id: int = Path(..., ge=1),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    pl = await get_price_list(db, list_id, current_user.id)
    if not pl:
        raise HTTPException(status_code=404, detail="List not found")
    return pl

# PATCH a price list
@router.patch("/lists/{list_id}", response_model=PriceListOut)
async def patch_list(
    list_id: int,
    payload: PriceListUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    pl = await update_price_list(db, list_id, current_user.id, payload)
    if not pl:
        raise HTTPException(status_code=404, detail="List not found")
    return pl

# Delete a price list
@router.delete("/lists/{list_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_list(
    list_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ok = await delete_price_list(db, list_id, current_user.id)
    if not ok:
        raise HTTPException(status_code=404, detail="List not found")
    return

# ----- PriceItem -----
@router.post("/lists/{list_id}/items", response_model=PriceItemOut, status_code=status.HTTP_201_CREATED)
async def add_item(
    list_id: int,
    payload: PriceItemCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    item = await add_price_item(db, list_id, current_user.id, payload)
    if not item:
        raise HTTPException(status_code=404, detail="List not found")
    return item

# GET a specific price item
@router.get("/lists/{list_id}/items", response_model=List[PriceItemOut])
async def items_of_list(
    list_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await list_price_items(db, list_id, current_user.id)

# PATCH a specific price item
@router.patch("/items/{item_id}", response_model=PriceItemOut)
async def patch_item(
    item_id: int,
    payload: PriceItemUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    item = await update_price_item(db, item_id, current_user.id, payload)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item


# Delete a price item
@router.delete("/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_item(
    item_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ok = await delete_price_item(db, item_id, current_user.id)
    if not ok:
        raise HTTPException(status_code=404, detail="Item not found")
    return