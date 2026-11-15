
import uuid

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt

from app.core.config import settings


oauth2_scheme = OAuth2PasswordBearer(tokenUrl='/auth/login')


def get_token_payload(token: str) -> dict:
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm]
        )
        if payload.get('type') != 'access':
            raise ValueError('Invalid token type')
        uuid.UUID(payload['sub'])
        return payload
    except (JWTError, ValueError, KeyError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Invalid or expired access token',
            headers={'WWW-Authenticate': 'Bearer'}
        )


async def get_current_user(
    token: str = Depends(oauth2_scheme)
) -> dict:
    return get_token_payload(token)


async def get_current_admin(
    user: dict = Depends(get_current_user)
) -> dict:
    if user.get('role') != 'ADMIN':
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail='Admin access required'
        )
    return user
