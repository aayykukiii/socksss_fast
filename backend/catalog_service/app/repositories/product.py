
import uuid

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.product import Product


def product_query():
    return select(Product).options(
        selectinload(Product.category),
        selectinload(Product.images),
        selectinload(Product.variants)
    )


async def get_product(db: AsyncSession, product_id: uuid.UUID):
    result = await db.execute(
        product_query().where(Product.id == product_id)
    )
    return result.scalar_one_or_none()


async def get_product_by_slug(db: AsyncSession, slug: str):
    result = await db.execute(
        product_query().where(Product.slug == slug)
    )
    return result.scalar_one_or_none()


async def list_products(
    db: AsyncSession,
    search: str | None,
    category_id: uuid.UUID | None,
    min_price: float | None,
    max_price: float | None,
    page: int,
    page_size: int
):
    query = product_query().where(Product.is_active.is_(True))

    if search:
        query = query.where(
            or_(
                Product.name.ilike(f'%{search}%'),
                Product.description.ilike(f'%{search}%')
            )
        )

    if category_id:
        query = query.where(Product.category_id == category_id)

    if min_price is not None:
        query = query.where(Product.price >= min_price)

    if max_price is not None:
        query = query.where(Product.price <= max_price)

    query = query.order_by(Product.created_at.desc())
    query = query.offset((page - 1) * page_size).limit(page_size)

    result = await db.execute(query)
    return list(result.scalars().unique().all())



async def create_product(db: AsyncSession, data: dict):
    from app.models.product_variant import ProductVariant

    variants = data.pop('variants')
    product = Product(**data)
    product.variants = [
        ProductVariant(**variant)
        for variant in variants
    ]
    db.add(product)
    await db.commit()
    return await get_product(db, product.id)



async def save_product(db: AsyncSession, product: Product):
    await db.commit()
    return await get_product(db, product.id)


async def delete_product(db: AsyncSession, product: Product):
    await db.delete(product)
    await db.commit()
