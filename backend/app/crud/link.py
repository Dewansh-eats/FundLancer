from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.models.link import Link
from app.schemas.link import LinkCreate, LinkUpdate


async def create_link(db: AsyncSession, user_id: int, data: LinkCreate) -> Link:
    link = Link(
        user_id=user_id,
        project_id=data.project_id,
        title=data.title,
        url=str(data.url),
        description=data.description,
        category=data.category,
    )
    db.add(link)
    await db.commit()
    await db.refresh(link)
    return link


async def list_links(db: AsyncSession, user_id: int, project_id: Optional[int] = None) -> List[Link]:
    stmt = select(Link).where(Link.user_id == user_id).order_by(Link.created_at.desc())
    if project_id is not None:
        stmt = stmt.where(Link.project_id == project_id)
    res = await db.execute(stmt)
    return res.scalars().all()


async def get_link(db: AsyncSession, user_id: int, link_id: int) -> Optional[Link]:
    res = await db.execute(select(Link).where(Link.link_id == link_id, Link.user_id == user_id))
    return res.scalars().first()


async def update_link(db: AsyncSession, user_id: int, link_id: int, data: LinkUpdate) -> Optional[Link]:
    link = await get_link(db, user_id, link_id)
    if not link:
        return None
    for k, v in data.dict(exclude_unset=True).items():
        if v is None:
            setattr(link, k, None)
        else:
            setattr(link, k, str(v) if k == "url" else v)
    await db.commit()
    await db.refresh(link)
    return link


async def delete_link(db: AsyncSession, user_id: int, link_id: int) -> bool:
    link = await get_link(db, user_id, link_id)
    if not link:
        return False
    await db.delete(link)
    await db.commit()
    return True

