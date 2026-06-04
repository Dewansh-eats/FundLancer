# app/routes/auth.py

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.crud.user import get_user_by_email
from app.core.security import (
    verify_password,
    create_access_token,
    issue_refresh_token,
    rotate_refresh_token,
)
from app.schemas import TokenPair, RefreshTokenIn


router = APIRouter(prefix="/auth", tags=["Auth"])

# Login endpoint for user authentication
@router.post("/login", response_model=TokenPair)
async def login(form_data: OAuth2PasswordRequestForm = Depends(), db: AsyncSession = Depends(get_db),):
    # get user by email
    user = await get_user_by_email(db, form_data.username)

    # Check if user exists and password is correct
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Create token pair for the authenticated user
    access_token = create_access_token({"sub": user.email})
    refresh_token = await issue_refresh_token(db, user_id=user.id, sub=user.email)
    return {"access_token": access_token, "refresh_token": refresh_token, "token_type": "bearer"}


@router.post("/refresh", response_model=TokenPair)
async def refresh_token(payload: RefreshTokenIn, db: AsyncSession = Depends(get_db)):
    # Validate and rotate refresh token; return new pair
    _, access, refresh = await rotate_refresh_token(db, token=payload.refresh_token)
    return {"access_token": access, "refresh_token": refresh, "token_type": "bearer"}


@router.post("/logout")
async def logout(payload: RefreshTokenIn, db: AsyncSession = Depends(get_db)):
    """Revoke the provided refresh token. Requires valid token and matching hash."""
    from app.core.security import decode_refresh_token, _hash_refresh_token  # local import to avoid cycle
    from app.crud.refresh_token import get_refresh_by_jti, revoke_refresh_by_jti

    data = decode_refresh_token(payload.refresh_token)
    jti = data.get("jti")
    if not jti:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid refresh token")

    stored = await get_refresh_by_jti(db, jti)
    if not stored or stored.revoked:
        # already revoked or unknown; treat as success to avoid oracle
        return {"detail": "logged out"}
# brutforce block
    from hmac import compare_digest
    candidate = _hash_refresh_token(payload.refresh_token)
    if not compare_digest(stored.token, candidate):
        # do not disclose details; generic error
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")

    await revoke_refresh_by_jti(db, jti)
    return {"detail": "logged out"}
