from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password
)
from app.models.user import User
from app.repositories import user as user_repository
from app.schemas.user import UserRegister


async def register_user(
    db: AsyncSession,
    data: UserRegister
) -> User:
    existing_user = await user_repository.get_user_by_email(
        db,
        data.email
    )

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail='Email already registered'
        )

    try:
        return await user_repository.create_user(
            db=db,
            email=data.email,
            full_name=data.full_name,
            hashed_password=hash_password(data.password)
        )
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail='Email already registered'
        )


async def authenticate_user(
    db: AsyncSession,
    email: str,
    password: str
) -> User:
    user = await user_repository.get_user_by_email(db, email)

    if (
        user is None
        or user.hashed_password is None
        or not verify_password(password, user.hashed_password)
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Invalid email or password',
            headers={'WWW-Authenticate': 'Bearer'}
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail='User account is inactive'
        )

    return user



def issue_tokens(user: User) -> dict:
    return {
        'access_token': create_access_token(
            user.id,
            user.role.value
        ),
        'refresh_token': create_refresh_token(user.id),
        'token_type': 'bearer'
    }



async def refresh_tokens(
    db: AsyncSession,
    refresh_token: str
) -> dict:
    try:
        payload = decode_token(refresh_token)
        if payload.get('type') != 'refresh':
            raise ValueError('Invalid token type')
        user_id = payload.get('sub')
    except (ValueError, TypeError, KeyError):
        user_id = None
    except Exception:
        user_id = None

    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Invalid refresh token'
        )

    import uuid

    try:
        parsed_user_id = uuid.UUID(user_id)
    except (ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Invalid refresh token'
        )

    user = await user_repository.get_user_by_id(
        db,
        parsed_user_id
    )

    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Invalid refresh token'
        )

    return issue_tokens(user)