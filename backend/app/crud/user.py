# app/crud/user.py
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update

from app.models.user import User
from app.schemas import UserCreate, UserUpdate
from app.core.passwords import get_password_hash, verify_password


# Get a user by email from the database
async def get_user_by_email(db: AsyncSession, email: str) -> Optional[User]:
    # normalize email to lower for consistent lookup
    normalized = email.strip().lower()
    result = await db.execute(select(User).where(User.email == normalized)) # SELECT * FROM users WHERE email = normalized
    return result.scalars().first()

# Create a new user in the database( we use this function to create both regular and superusers)
async def create_user(db: AsyncSession,data: UserCreate,*,is_superuser: bool = False,role: str = "user",) -> User:

    # store email normalized
    email = data.email.strip().lower()

    user = User(
        email=email,
        full_name=data.full_name,
        hashed_password=get_password_hash(data.password), # hash the password!!!
        avatar_url=data.avatar_url,
        bio=data.bio,
        phone_number=data.phone_number,
        country=data.country,
        city=data.city,
        timezone=data.timezone,
        settings=data.settings or {},
        is_active=True,
        is_superuser=is_superuser,
        role=role,
    )
    db.add(user) # Create a new user object and add it to the session
    await db.commit()
    await db.refresh(user)
    return user

# Authenticate a user by email and password
async def authenticate_user(db: AsyncSession, email: str, password: str) -> Optional[User]:
    # Search for user by email
    user = await get_user_by_email(db, email)
    if not user:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user


# Get list of users with pagination
async def list_users(db: AsyncSession, skip: int = 0, limit: int = 50) -> List[User]:
    # simple pagination; no unsafe selectinload("*")
    result = await db.execute(
        select(User)
        .offset(skip)
        .limit(limit)
        .order_by(User.id.desc())
    )
    return result.scalars().all()


async def update_user(db: AsyncSession, user_id: int, data: UserUpdate) -> Optional[User]:
    """
    Update allowed profile fields. We intentionally do NOT allow updating email here
    to avoid conflicts with login and uniqueness. If password is present in the
    schema, it will be hashed and saved into `hashed_password`.
    """
    incoming = data.model_dump(exclude_unset=True)

    # whitelist of fields user is allowed to change via /users/me
    allowed_fields = {
        "full_name",
        "avatar_url",
        "bio",
        "phone_number",
        "country",
        "city",
        "timezone",
        "settings",
        # "password" is handled specially below
    }

    # Build update dict
    fields: dict = {k: v for k, v in incoming.items() if k in allowed_fields}

    # handle password if provided in schema
    if "password" in incoming and incoming["password"]:
        fields["hashed_password"] = get_password_hash(incoming["password"])

    if not fields:
        # nothing to update; just return current state
        result = await db.execute(select(User).where(User.id == user_id))
        return result.scalars().first()

    await db.execute(
        update(User)
        .where(User.id == user_id)
        .values(**fields)
    )
    await db.commit()

    result = await db.execute(select(User).where(User.id == user_id))
    return result.scalars().first()

# Set a user as superuser (admin) or regular user
async def set_superuser(db: AsyncSession, user_id: int, is_super: bool) -> Optional[User]:
    # Get the user by ID
    user = await db.get(User, user_id)
    if not user:
        return None
    # Update the user's is_superuser field and role
    user.is_superuser = is_super
    if is_super:
        user.role = "admin"
    await db.commit()
    await db.refresh(user)
    return user
