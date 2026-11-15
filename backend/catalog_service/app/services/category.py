
from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.repositories import category as repository


async def list_categories(db: AsyncSession, active_only: bool = True):
    return await repository.list_categories(db, active_only)


async def create_category(db: AsyncSession, data):
    try:
        return await repository.create_category(
            db,
            data.model_dump()
        )
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=409,
            detail='Category name or slug already exists'
        )


async def update_category(db: AsyncSession, category_id, data):
    category = await repository.get_category(db, category_id)
    if category is None:
        raise HTTPException(status_code=404, detail='Category not found')

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(category, key, value)

    try:
        return await repository.save_category(db, category)
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=409,
            detail='Category name or slug already exists'
        )
