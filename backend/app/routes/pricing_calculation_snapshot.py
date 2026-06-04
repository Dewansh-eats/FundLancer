from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user
from app.database import get_db
from app.models.user import User
from app.schemas.pricing_calculation_snapshot import (
    PricingCalculationSnapshotCreate,
    PricingCalculationSnapshotOut,
    PricingCalculationSnapshotUpdateTitle,
)
from app.crud import pricing_calculation_snapshot as crud_snap


router = APIRouter(prefix="/pricing/snapshots", tags=["Pricing Snapshots"])


@router.post("/", response_model=PricingCalculationSnapshotOut, status_code=201)
async def create_pricing_snapshot(
    payload: PricingCalculationSnapshotCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    snap = await crud_snap.create_snapshot(
        db,
        user_id=current_user.id,
        payload_json=payload.payload_json,
        result_json=payload.result_json,
    )
    return snap


@router.get("/", response_model=List[PricingCalculationSnapshotOut])
async def list_my_pricing_snapshots(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    limit: int = 50,
    offset: int = 0,
):
    return await crud_snap.list_snapshots(db, user_id=current_user.id, limit=limit, offset=offset)


@router.get("/{snapshot_id}", response_model=PricingCalculationSnapshotOut)
async def get_my_pricing_snapshot(
    snapshot_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    snap = await crud_snap.get_snapshot(db, user_id=current_user.id, snapshot_id=snapshot_id)
    if not snap:
        raise HTTPException(status_code=404, detail="Snapshot not found")
    return snap


@router.delete("/{snapshot_id}", status_code=204)
async def delete_my_pricing_snapshot(
    snapshot_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ok = await crud_snap.delete_snapshot(db, user_id=current_user.id, snapshot_id=snapshot_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Snapshot not found")
    return None


@router.delete("/", status_code=204)
async def delete_all_my_pricing_snapshots(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await crud_snap.delete_all_snapshots(db, user_id=current_user.id)
    return None


@router.patch("/{snapshot_id}", response_model=PricingCalculationSnapshotOut)
async def update_my_pricing_snapshot_title(
    snapshot_id: int,
    payload: PricingCalculationSnapshotUpdateTitle,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    snap = await crud_snap.update_snapshot_title(
        db, user_id=current_user.id, snapshot_id=snapshot_id, title=payload.title
    )
    if not snap:
        raise HTTPException(status_code=404, detail="Snapshot not found")
    return snap
