from fastapi import APIRouter, Depends
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db
from app.schemas import TokenResponse, UserRegister, UserResponse
from app.services.auth import (
    authenticate_user,
    issue_tokens,
    refresh_tokens,
    register_user
)


router = APIRouter(prefix='/auth', tags=['Authentication'])


class RefreshRequest(BaseModel):
    refresh_token: str


@router.post(
    '/register',
    response_model=UserResponse,
    status_code=201
)
async def register(
    data: UserRegister,
    db: AsyncSession = Depends(get_db)
):
    return await register_user(db, data)


@router.post('/login', response_model=TokenResponse)
async def login(
    form: OAuth2PasswordRequestForm = Depends(),
    db: AsyncSession = Depends(get_db)
):
    user = await authenticate_user(
        db,
        form.username,
        form.password
    )
    return issue_tokens(user)


@router.post('/refresh', response_model=TokenResponse)
async def refresh(
    data: RefreshRequest,
    db: AsyncSession = Depends(get_db)
):
    return await refresh_tokens(db, data.refresh_token)