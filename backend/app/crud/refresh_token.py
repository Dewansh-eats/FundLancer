# app/crud/refresh_token.py
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from app.models.refresh_token import RefreshToken

# Note: we store token SHA-256 hash in RefreshToken.token
async def save_refresh_token(
    db: AsyncSession,
    *,
    user_id: int,
    jti: str,
    token_hash: str,
    expires_at: datetime,
):
    obj = RefreshToken(user_id=user_id, jti=jti, token=token_hash, expires_at=expires_at, revoked=False)
    db.add(obj)
    await db.commit()
    await db.refresh(obj)
    return obj

async def get_refresh_by_jti(db: AsyncSession, jti: str):
    q = select(RefreshToken).where(RefreshToken.jti == jti)
    res = await db.execute(q)
    return res.scalars().first()

async def revoke_refresh_by_jti(db: AsyncSession, jti: str):
    q = (
        update(RefreshToken)
        .where(RefreshToken.jti == jti)
        .values(revoked=True)
    )
    await db.execute(q)
    await db.commit()
