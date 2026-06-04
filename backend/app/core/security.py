from datetime import datetime, timedelta, timezone
from typing import Optional
from uuid import uuid4
import hashlib
import hmac
import logging

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError, ExpiredSignatureError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.settings import settings
from app.core.passwords import verify_password, get_password_hash
from app.database import get_db
from app.crud.user import get_user_by_email
from app.crud.refresh_token import save_refresh_token, get_refresh_by_jti, revoke_refresh_by_jti


logger = logging.getLogger(__name__)

# Settings snapshot
ALGORITHM = settings.algorithm
JWT_ACCESS_SECRET = settings.jwt_access_secret
JWT_ACCESS_TOKEN_EXPIRE_MINUTES = settings.jwt_access_token_expire_minutes
JWT_REFRESH_SECRET = settings.jwt_refresh_secret or settings.jwt_access_secret
JWT_REFRESH_TOKEN_EXPIRE_DAYS = settings.jwt_refresh_token_expire_days


# Warn if using default dev secret!!!
if JWT_ACCESS_SECRET == "devsecretchangeme":
    logger.warning("Using default dev JWT secret. Do NOT use in production.")
if (settings.jwt_refresh_secret is None) or (JWT_REFRESH_SECRET == "devsecretchangeme"):
    logger.warning("Using access secret or dev secret for refresh tokens. Configure JWT_REFRESH_SECRET for production.")

# Create a JWT access token
def create_access_token(data: dict, expires_minutes: int = JWT_ACCESS_TOKEN_EXPIRE_MINUTES) -> str:
    to_encode = data.copy()
    sub = None
    try:
        sub = to_encode.get("sub")
    except Exception:
        pass
    logger.debug("Issuing access token for sub=%s exp=%s min", sub, expires_minutes)
    expire = datetime.now(tz=timezone.utc) + timedelta(minutes=expires_minutes)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_ACCESS_SECRET, algorithm=ALGORITHM)

# Create a JWT refresh token payload
def create_refresh_token_data(sub: str) -> dict:
    now = datetime.now(tz=timezone.utc)
    exp = now + timedelta(days=JWT_REFRESH_TOKEN_EXPIRE_DAYS)
    jti = uuid4().hex
    return {"sub": sub, "type": "refresh", "jti": jti, "exp": exp}

# Hash a refresh token for secure storage
def _hash_refresh_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()

# Issue a new refresh token and persist its hash
async def issue_refresh_token(db: AsyncSession, *, user_id: int, sub: str) -> str:
    payload = create_refresh_token_data(sub)
    # IMPORTANT: jose.jwt.encode mutates payload["exp"] -> int; preserve datetime for DB first
    expires_at_dt = payload.get("exp")
    token = jwt.encode(payload.copy(), JWT_REFRESH_SECRET, algorithm=ALGORITHM)
    # persist for revocation/rotation checks
    token_hash = _hash_refresh_token(token)
    await save_refresh_token(
        db,
        user_id=user_id,
        jti=payload["jti"],
        token_hash=token_hash,
        expires_at=expires_at_dt,
    )
    return token

# Decode and validate a refresh token
def decode_refresh_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, JWT_REFRESH_SECRET, algorithms=[ALGORITHM])
        if payload.get("type") != "refresh":
            raise JWTError("Not a refresh token")
        return payload
    except ExpiredSignatureError:
        logger.info("Expired refresh token")
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token expired")
    except JWTError as e:
        logger.warning("Invalid refresh token: %s", str(e))
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")


async def rotate_refresh_token(db: AsyncSession, *, token: str) -> tuple[str, str, str]:
    """Validate existing refresh token, revoke it, and issue a new one.
    Returns (sub, new_access_token, new_refresh_token).
    """
    payload = decode_refresh_token(token)
    jti = payload.get("jti")
    sub = payload.get("sub")
    if not jti or not sub:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token payload")

    # ensure token exists and not revoked
    stored = await get_refresh_by_jti(db, jti)
    candidate_hash = _hash_refresh_token(token)
    if not stored or stored.revoked or not hmac.compare_digest(stored.token, candidate_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token revoked or invalid")

    # revoke old token
    await revoke_refresh_by_jti(db, jti)

    # issue new tokens
    access = create_access_token({"sub": sub})
    new_refresh = await issue_refresh_token(db, user_id=stored.user_id, sub=sub)
    return sub, access, new_refresh


# OAuth2 scheme for token extraction
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

# Dependency to get the current authenticated user
async def get_current_user(
    db: AsyncSession = Depends(get_db),
    token: str = Depends(oauth2_scheme),
):
    logger.debug("Authenticating request with bearer token")
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        # Decode the JWT token
        payload = jwt.decode(token, JWT_ACCESS_SECRET, algorithms=[ALGORITHM])
        email: Optional[str] = payload.get("sub")
        logger.debug("Decoded token; sub=%s", email)
        if email is None:
            raise credentials_exception
    except ExpiredSignatureError:
        logger.info("Expired access token")
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expired")
    except JWTError as e:
        logger.warning("Invalid access token: %s", str(e))
        raise credentials_exception

    # Fetch the user from the database
    user = await get_user_by_email(db, email)
    if not user or not user.is_active:
        if not user:
            logger.info("User not found for sub=%s", email)
        else:
            logger.info("Inactive user for sub=%s", email)
        raise credentials_exception
    logger.debug("Authenticated user id=%s sub=%s", getattr(user, "id", None), getattr(user, "email", None))
    return user
