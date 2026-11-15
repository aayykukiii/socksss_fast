from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import (
    get_current_admin,
    get_current_user
)
from app.db.database import get_db
from app.models.user import User
from app.repositories.user import update_user
from app.schemas.user import UserResponse, UserUpdate


router = APIRouter(prefix='/users', tags=['Users'])


@router.get('/me', response_model=UserResponse)
async def get_me(
    user: User = Depends(get_current_user)
):
    return user


@router.patch('/me', response_model=UserResponse)
async def update_me(
    data: UserUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if data.full_name is None:
        return user

    return await update_user(db, user, data.full_name)


@router.get('/admin', response_model=list[UserResponse])
async def admin_access(
    user: User = Depends(get_current_admin)
):
    return [user]