import uuid
from decimal import Decimal

import pytest
from pydantic import ValidationError

from app.schemas.category import CategoryCreate
from app.schemas.product import ProductCreate, ProductUpdate


def valid_product_data():
    return {
        'category_id': uuid.uuid4(),
        'name': 'Cotton Socks',
        'slug': 'cotton-socks',
        'price': '599.00',
        'variants': [
            {
                'size': 'M',
                'color': 'Black',
                'price': '599.00',
                'stock': 10,
                'sku': 'SOCKS-BLK-M'
            }
        ]
    }


def test_category_create_valid_data():
    category = CategoryCreate(
        name='Sportswear',
        slug='sportswear'
    )

    assert category.name == 'Sportswear'
    assert category.slug == 'sportswear'


def test_category_create_rejects_short_name():
    with pytest.raises(ValidationError):
        CategoryCreate(name='A', slug='sportswear')


def test_product_create_valid_data():
    product = ProductCreate(**valid_product_data())

    assert product.name == 'Cotton Socks'
    assert product.price == Decimal('599.00')
    assert len(product.variants) == 1


def test_product_create_requires_at_least_one_variant():
    data = valid_product_data()
    data['variants'] = []

    with pytest.raises(ValidationError):
        ProductCreate(**data)


def test_product_create_rejects_zero_price():
    data = valid_product_data()
    data['price'] = '0'

    with pytest.raises(ValidationError):
        ProductCreate(**data)


@pytest.mark.parametrize(
    'field',
    ['category_id', 'name', 'price', 'is_active']
)
def test_product_update_rejects_null_required_fields(field):
    with pytest.raises(ValidationError):
        ProductUpdate(**{field: None})


def test_product_update_allows_null_description():
    product = ProductUpdate(description=None)

    assert 'description' in product.model_fields_set
    assert product.description is None


def test_product_update_accepts_valid_price():
    product = ProductUpdate(price='799.90')

    assert product.price == Decimal('799.90')