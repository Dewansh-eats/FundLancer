from typing import Optional, List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, delete
from sqlalchemy.orm import joinedload

from app.models.project import Project, ProjectMilestone
from app.models.note import Note
from app.models.link import Link
from app.models.activity import Activity
from app.models.invoice import Invoice
from app.models.transaction import Transaction
from app.schemas.project import ProjectCreate, ProjectUpdate, MilestoneCreate, MilestoneUpdate

# --- projects ---
# Create a new project, optionally with milestones
async def create_project(db: AsyncSession, user_id: int, data: ProjectCreate) -> Project:
    proj = Project(
        user_id=user_id,
        name=data.name,
        description=data.description,
        status=data.status,
        priority=data.priority,
        budget=data.budget,
        actual_cost=data.actual_cost,
        deadline=data.deadline,
        is_pinned=data.is_pinned,
        completion_percentage=data.completion_percentage,
        is_paid=data.is_paid,
        agreed_price=data.agreed_price,
    )
    db.add(proj)
    await db.flush()

    # If there are milestones, add them
    for m in data.milestones or []:
        db.add(ProjectMilestone(
            project_id=proj.id,
            title=m.title,
            notes=m.notes,
            status=m.status,
            order_index=m.order_index,
            due_date=m.due_date,
            completed_at=m.completed_at,
        ))

    await db.commit()
    await db.refresh(proj)
    return proj


# List projects for a user with optional filters and pagination
async def list_my_projects(
    db: AsyncSession,
    user_id: int,
    limit: int = 50,
    offset: int = 0,
    status: Optional[str] = None,
    pinned: Optional[bool] = None,
) -> List[Project]:
    """
    List current user's projects with optional status/pinned filters and pagination.
    This matches the signature expected by routes.
    """
    stmt = (
        select(Project)
        .options(joinedload(Project.milestones))
        .where(Project.user_id == user_id)
    )

    # Optional filters
    if status:
        try:
            from app.models.project import ProjectStatus  # local import to avoid circulars
            status_enum = ProjectStatus(status)
            stmt = stmt.where(Project.status == status_enum)
        except Exception:
            # If invalid status value provided, ignore filter (route may validate instead)
            pass

    if pinned is not None:
        stmt = stmt.where(Project.is_pinned == pinned)

    stmt = stmt.order_by(Project.created_at.desc()).offset(offset).limit(limit)

    res = await db.execute(stmt)
    return list(res.scalars().unique().all())

async def get_projects_for_user(db: AsyncSession, user_id: int) -> List[Project]:
    res = await list_my_projects(db, user_id=user_id, limit=50, offset=0, status=None, pinned=None)
    return res

async def get_project(db: AsyncSession, project_id: int, user_id: int) -> Optional[Project]:
    res = await db.execute(
        select(Project)
        .options(joinedload(Project.milestones))
        .where(Project.id == project_id, Project.user_id == user_id)
    )
    return res.scalars().first()

async def update_project(db: AsyncSession, project_id: int, user_id: int, data: ProjectUpdate) -> Optional[Project]:
    fields = {k: v for k, v in data.model_dump(exclude_unset=True).items()}
    if not fields:
        return await get_project(db, project_id, user_id)
    await db.execute(
        update(Project)
        .where(Project.id == project_id, Project.user_id == user_id)
        .values(**fields)
    )
    await db.commit()
    return await get_project(db, project_id, user_id)

async def delete_project(db: AsyncSession, project_id: int, user_id: int) -> bool:
    # First, nullify or remove dependent rows to avoid FK errors
    # Set nullable FKs to NULL for user's rows attached to this project
    await db.execute(
        update(Note).where(Note.project_id == project_id, Note.user_id == user_id).values(project_id=None)
    )
    await db.execute(
        update(Link).where(Link.project_id == project_id, Link.user_id == user_id).values(project_id=None)
    )
    await db.execute(
        update(Activity).where(Activity.project_id == project_id, Activity.user_id == user_id).values(project_id=None)
    )
    await db.execute(
        update(Invoice).where(Invoice.project_id == project_id, Invoice.user_id == user_id).values(project_id=None)
    )
    await db.execute(
        update(Transaction).where(Transaction.project_id == project_id, Transaction.user_id == user_id).values(project_id=None)
    )

    # Delete milestones associated with this project (owned by user)
    await db.execute(
        delete(ProjectMilestone).where(ProjectMilestone.project_id == project_id)
    )

    # Finally, delete the project
    res = await db.execute(
        delete(Project).where(Project.id == project_id, Project.user_id == user_id)
    )
    await db.commit()
    return res.rowcount > 0

# --- milestones ---
async def add_milestone(db: AsyncSession, project_id: int, user_id: int, data: MilestoneCreate) -> Optional[ProjectMilestone]:
    # Check project ownership
    proj = await get_project(db, project_id, user_id)
    if not proj:
        return None
    m = ProjectMilestone(
        project_id=project_id,
        title=data.title,
        notes=data.notes,
        status=data.status,
        order_index=data.order_index,
        due_date=data.due_date,
        completed_at=data.completed_at,
    )
    db.add(m)
    await db.commit()
    await db.refresh(m)
    return m

async def update_milestone(db: AsyncSession, milestone_id: int, user_id: int, data: MilestoneUpdate) -> Optional[ProjectMilestone]:
    # Check milestone exists and belongs to a project owned by user
    res = await db.execute(
        select(ProjectMilestone)
        .join(Project, Project.id == ProjectMilestone.project_id)
        .where(ProjectMilestone.id == milestone_id, Project.user_id == user_id)
    )
    m = res.scalars().first()
    if not m:
        return None

    fields = {k: v for k, v in data.model_dump(exclude_unset=True).items()}
    for k, v in fields.items():
        setattr(m, k, v)
    await db.commit()
    await db.refresh(m)
    return m

async def delete_milestone(db: AsyncSession, milestone_id: int, user_id: int) -> bool:
    res = await db.execute(
        delete(ProjectMilestone)
        .where(
            ProjectMilestone.id == milestone_id,
            ProjectMilestone.project_id.in_(
                select(Project.id).where(Project.user_id == user_id)
            ),
        )
    )
    await db.commit()
    return res.rowcount > 0

# --- Thin wrappers expected by routes (keep names consistent with routers) ---
async def get_my_project(db: AsyncSession, user_id: int, project_id: int) -> Optional[Project]:
    return await get_project(db, project_id=project_id, user_id=user_id)

async def update_my_project(db: AsyncSession, user_id: int, project_id: int, data: ProjectUpdate) -> Optional[Project]:
    return await update_project(db, project_id=project_id, user_id=user_id, data=data)

async def delete_my_project(db: AsyncSession, user_id: int, project_id: int) -> bool:
    return await delete_project(db, project_id=project_id, user_id=user_id)
