
import uuid
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from redis.asyncio import Redis
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_admin
from app.db.database import get_db, get_redis
from app.schemas.product import ProductCreate, ProductResponse, ProductUpdate
from app.services import product as service


router = APIRouter(prefix='/products', tags=['Products'])


@router.get('', response_model=list[ProductResponse])
async def get_products(
    search: str | None = Query(default=None, max_length=100),
    category_id: uuid.UUID | None = None,
    min_price: Decimal | None = Query(default=None, ge=0),
    max_price: Decimal | None = Query(default=None, ge=0),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis)
):
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(status_code=422, detail='Invalid price range')

    return await service.list_products(
        db,
        redis,
        search,
        category_id,
        float(min_price) if min_price is not None else None,
        float(max_price) if max_price is not None else None,
        page,
        page_size
    )


@router.get('/{product_id}', response_model=ProductResponse)
async def get_product(
    product_id: uuid.UUID,
    db: AsyncSession = Depends(get_db)
):
    return await service.get_product(db, product_id)


@router.post(
    '',
    response_model=ProductResponse,
    status_code=status.HTTP_201_CREATED
)
async def create_product(
    data: ProductCreate,
    db: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis),
    admin: dict = Depends(get_current_admin)
):
    return await service.create_product(db, redis, data)


@router.patch('/{product_id}', response_model=ProductResponse)
async def update_product(
    product_id: uuid.UUID,
    data: ProductUpdate,
    db: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis),
    admin: dict = Depends(get_current_admin)
):
    return await service.update_product(db, redis, product_id, data)


@router.delete('/{product_id}', status_code=status.HTTP_204_NO_CONTENT)
async def delete_product(
    product_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis),
    admin: dict = Depends(get_current_admin)
):
    await service.delete_product(db, redis, product_id)
