from typing import List, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.pricing_calculation_snapshot import PricingCalculationSnapshot


async def create_snapshot(
    db: AsyncSession,
    *,
    user_id: int,
    payload_json: dict,
    result_json: dict,
) -> PricingCalculationSnapshot:
    snap = PricingCalculationSnapshot(
        user_id=user_id,
        payload_json=payload_json,
        result_json=result_json,
    )
    db.add(snap)
    await db.commit()
    await db.refresh(snap)
    return snap


async def get_snapshot(db: AsyncSession, *, user_id: int, snapshot_id: int) -> Optional[PricingCalculationSnapshot]:
    q = select(PricingCalculationSnapshot).where(
        PricingCalculationSnapshot.id == snapshot_id,
        PricingCalculationSnapshot.user_id == user_id,
    )
    res = await db.execute(q)
    return res.scalars().first()


async def list_snapshots(
    db: AsyncSession,
    *,
    user_id: int,
    limit: int = 50,
    offset: int = 0,
) -> List[PricingCalculationSnapshot]:
    q = (
        select(PricingCalculationSnapshot)
        .where(PricingCalculationSnapshot.user_id == user_id)
        .order_by(PricingCalculationSnapshot.id.desc())
        .limit(limit)
        .offset(offset)
    )
    res = await db.execute(q)
    return res.scalars().all()


async def delete_snapshot(
    db: AsyncSession, *, user_id: int, snapshot_id: int
) -> bool:
    snap = await get_snapshot(db, user_id=user_id, snapshot_id=snapshot_id)
    if not snap:
        return False
    await db.delete(snap)
    await db.commit()
    return True


async def delete_all_snapshots(db: AsyncSession, *, user_id: int) -> int:
    # fetch ids then delete for ownership safety in orm mode
    snaps = await list_snapshots(db, user_id=user_id, limit=10_000, offset=0)
    count = 0
    for s in snaps:
        await db.delete(s)
        count += 1
    if count:
        await db.commit()
    return count


async def update_snapshot_title(
    db: AsyncSession, *, user_id: int, snapshot_id: int, title: str
) -> Optional[PricingCalculationSnapshot]:
    snap = await get_snapshot(db, user_id=user_id, snapshot_id=snapshot_id)
    if not snap:
        return None
    # store title inside result_json for flexibility without schema migration
    rj = dict(snap.result_json or {})
    rj["title"] = title
    snap.result_json = rj
    await db.commit()
    await db.refresh(snap)
    return snap
