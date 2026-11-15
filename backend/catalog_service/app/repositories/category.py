
import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.category import Category


async def get_category(db: AsyncSession, category_id: uuid.UUID):
    return await db.get(Category, category_id)


async def get_category_by_slug(db: AsyncSession, slug: str):
    result = await db.execute(
        select(Category).where(Category.slug == slug)
    )
    return result.scalar_one_or_none()


async def list_categories(db: AsyncSession, active_only: bool = True):
    query = select(Category).order_by(Category.name)
    if active_only:
        query = query.where(Category.is_active.is_(True))
    result = await db.execute(query)
    return list(result.scalars().all())


async def create_category(db: AsyncSession, data: dict):
    category = Category(**data)
    db.add(category)
    await db.commit()
    await db.refresh(category)
    return category


async def save_category(db: AsyncSession, category: Category):
    await db.commit()
    await db.refresh(category)
    return category
