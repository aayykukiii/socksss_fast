
import uuid

from fastapi import HTTPException
from redis.asyncio import Redis
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.repositories import category as category_repository
from app.repositories import product as product_repository
from app.schemas.product import ProductResponse


async def clear_catalog_cache(redis: Redis):
    async for key in redis.scan_iter('catalog:*'):
        await redis.delete(key)


async def list_products(
    db: AsyncSession,
    redis: Redis,
    search: str | None,
    category_id: uuid.UUID | None,
    min_price: float | None,
    max_price: float | None,
    page: int,
    page_size: int
):
    cache_key = (
        f'catalog:products:{search}:{category_id}:'
        f'{min_price}:{max_price}:{page}:{page_size}'
    )
    cached = await redis.get(cache_key)

    if cached:
        import json
        return json.loads(cached)

    products = await product_repository.list_products(
        db,
        search,
        category_id,
        min_price,
        max_price,
        page,
        page_size
    )

    data = [
        ProductResponse.model_validate(product).model_dump(mode='json')
        for product in products
    ]

    import json
    await redis.set(cache_key, json.dumps(data), ex=60)
    return data


async def get_product(db: AsyncSession, product_id: uuid.UUID):
    product = await product_repository.get_product(db, product_id)

    if product is None or not product.is_active:
        raise HTTPException(status_code=404, detail='Product not found')

    return product


async def create_product(
    db: AsyncSession,
    redis: Redis,
    data
):
    category = await category_repository.get_category(db, data.category_id)

    if category is None or not category.is_active:
        raise HTTPException(status_code=400, detail='Invalid category')

    try:
        product = await product_repository.create_product(
            db,
            data.model_dump()
        )
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=409,
            detail='Product slug or variant SKU already exists'
        )
    except Exception:
        await db.rollback()
        raise

    await clear_catalog_cache(redis)
    return product


async def update_product(
    db: AsyncSession,
    redis: Redis,
    product_id: uuid.UUID,
    data
):
    product = await product_repository.get_product(db, product_id)

    if product is None:
        raise HTTPException(status_code=404, detail='Product not found')

    changes = data.model_dump(exclude_unset=True)

    for field in ('category_id', 'name', 'price', 'is_active'):
        if field in changes and changes[field] is None:
            raise HTTPException(
                status_code=422,
                detail=f'{field} cannot be null'
            )

    if 'category_id' in changes:
        category = await category_repository.get_category(
            db,
            changes['category_id']
        )

        if category is None or not category.is_active:
            raise HTTPException(status_code=400, detail='Invalid category')

    for key, value in changes.items():
        setattr(product, key, value)

    try:
        updated_product = await product_repository.save_product(db, product)
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=409,
            detail='Product slug or variant SKU already exists'
        )
    except Exception:
        await db.rollback()
        raise

    await clear_catalog_cache(redis)
    return updated_product


async def delete_product(
    db: AsyncSession,
    redis: Redis,
    product_id: uuid.UUID
):
    product = await product_repository.get_product(db, product_id)

    if product is None:
        raise HTTPException(status_code=404, detail='Product not found')

    await product_repository.delete_product(db, product)
    await clear_catalog_cache(redis)
