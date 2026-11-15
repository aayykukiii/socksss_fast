
import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_admin
from app.db.database import get_db
from app.schemas.category import (
    CategoryCreate,
    CategoryResponse,
    CategoryUpdate
)
from app.services import category as service


router = APIRouter(prefix='/categories', tags=['Categories'])


@router.get('', response_model=list[CategoryResponse])
async def get_categories(
    db: AsyncSession = Depends(get_db)
):
    return await service.list_categories(db)


@router.post(
    '',
    response_model=CategoryResponse,
    status_code=status.HTTP_201_CREATED
)
async def create_category(
    data: CategoryCreate,
    db: AsyncSession = Depends(get_db),
    admin: dict = Depends(get_current_admin)
):
    return await service.create_category(db, data)


@router.patch('/{category_id}', response_model=CategoryResponse)
async def update_category(
    category_id: uuid.UUID,
    data: CategoryUpdate,
    db: AsyncSession = Depends(get_db),
    admin: dict = Depends(get_current_admin)
):
    return await service.update_category(db, category_id, data)
