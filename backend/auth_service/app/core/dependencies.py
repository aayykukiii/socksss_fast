import uuid

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import decode_token
from app.db.database import get_db
from app.models.user import User, UserRole
from app.repositories.user import get_user_by_id


oauth2_scheme = OAuth2PasswordBearer(tokenUrl='/auth/login')


async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db)
) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail='Could not validate credentials',
        headers={'WWW-Authenticate': 'Bearer'}
    )

    try:
        payload = decode_token(token)
        if payload.get('type') != 'access':
            raise credentials_exception
        user_id = uuid.UUID(payload['sub'])
    except (JWTError, ValueError, KeyError, TypeError):
        raise credentials_exception

    user = await get_user_by_id(db, user_id)

    if user is None or not user.is_active:
        raise credentials_exception

    return user


async def get_current_admin(
    user: User = Depends(get_current_user)
) -> User:
    if user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail='Admin access required'
        )
    return user