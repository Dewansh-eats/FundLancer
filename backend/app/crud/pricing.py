# app/crud/pricing.py
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, delete
from sqlalchemy.orm import selectinload

from app.models.pricing import PriceList, PriceItem

# ----- PriceList -----
async def create_price_list(db: AsyncSession, owner_id: int, data) -> PriceList:
    pl = PriceList(
        owner_id=owner_id,
        name=data.name,
        description=data.description,
        currency=data.currency,
        is_active=data.is_active,
    )
    db.add(pl)
    await db.commit()
    await db.refresh(pl)
    return pl

async def get_price_list(db: AsyncSession, list_id: int, owner_id: int) -> Optional[PriceList]:
    q = (
        select(PriceList)
        .where(PriceList.id == list_id, PriceList.owner_id == owner_id)
        .options(selectinload(PriceList.items))
    )
    res = await db.execute(q)
    return res.scalars().first()

async def list_price_lists(db: AsyncSession, owner_id: int, limit: int = 50, offset: int = 0) -> List[PriceList]:
    q = (
        select(PriceList)
        .where(PriceList.owner_id == owner_id)
        .order_by(PriceList.id.desc())
        .limit(limit)
        .offset(offset)
    )
    res = await db.execute(q)
    return res.scalars().all()

async def update_price_list(db: AsyncSession, list_id: int, owner_id: int, data) -> Optional[PriceList]:
    fields = {k: v for k, v in data.model_dump(exclude_unset=True).items()}
    if not fields:
        return await get_price_list(db, list_id, owner_id)
    await db.execute(
        update(PriceList)
        .where(PriceList.id == list_id, PriceList.owner_id == owner_id)
        .values(**fields)
    )
    await db.commit()
    return await get_price_list(db, list_id, owner_id)

async def delete_price_list(db: AsyncSession, list_id: int, owner_id: int) -> bool:
    res = await db.execute(
        delete(PriceList).where(PriceList.id == list_id, PriceList.owner_id == owner_id)
    )
    await db.commit()
    return res.rowcount > 0

# ----- PriceItem -----
async def add_price_item(db: AsyncSession, list_id: int, owner_id: int, data) -> Optional[PriceItem]:
    # ensure list belongs to owner
    plist = await get_price_list(db, list_id, owner_id)
    if not plist:
        return None
    item = PriceItem(
        list_id=list_id,
        name=data.name,
        unit=data.unit,
        unit_price=data.unit_price,
        currency=data.currency or plist.currency,
        tags=data.tags,
        active=data.active,
    )
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item

async def list_price_items(db: AsyncSession, list_id: int, owner_id: int) -> List[PriceItem]:
    # ensure list belongs to owner
    plist = await get_price_list(db, list_id, owner_id)
    if not plist:
        return []
    q = select(PriceItem).where(PriceItem.list_id == list_id).order_by(PriceItem.id.desc())
    res = await db.execute(q)
    return res.scalars().all()

async def get_price_item(db: AsyncSession, item_id: int, owner_id: int) -> Optional[PriceItem]:
    # join to ensure ownership
    q = (
        select(PriceItem)
        .join(PriceList, PriceItem.list_id == PriceList.id)
        .where(PriceItem.id == item_id, PriceList.owner_id == owner_id)
    )
    res = await db.execute(q)
    return res.scalars().first()

async def update_price_item(db: AsyncSession, item_id: int, owner_id: int, data) -> Optional[PriceItem]:
    # verify ownership
    item = await get_price_item(db, item_id, owner_id)
    if not item:
        return None
    fields = {k: v for k, v in data.model_dump(exclude_unset=True).items()}
    if not fields:
        return item
    await db.execute(
        update(PriceItem)
        .where(PriceItem.id == item_id)
        .values(**fields)
    )
    await db.commit()
    return await get_price_item(db, item_id, owner_id)

async def delete_price_item(db: AsyncSession, item_id: int, owner_id: int) -> bool:
    item = await get_price_item(db, item_id, owner_id)
    if not item:
        return False
    res = await db.execute(delete(PriceItem).where(PriceItem.id == item_id))
    await db.commit()
    return res.rowcount > 0