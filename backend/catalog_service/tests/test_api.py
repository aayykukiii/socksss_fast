import pytest
from fastapi.testclient import TestClient

from main import app
from app.core.security import get_current_admin
from app.db.database import get_db, get_redis
from app.services import category as category_service
from app.services import product as product_service


async def fake_db():
    yield object()


async def fake_redis():
    yield object()


# @pytest.fixture
# def client():
#     app.dependency_overrides[get_db] = fake_db
#     app.dependency_overrides[get_redis] = fake_redis

#     with TestClient(app) as test_client:
#         yield test_client

#     app.dependency_overrides.clear()

@pytest.fixture
def client():
    app.dependency_overrides[get_db] = fake_db
    app.dependency_overrides[get_redis] = fake_redis

    test_client = TestClient(app)
    yield test_client

    test_client.close()
    app.dependency_overrides.clear()
    

def test_health(client):
    response = client.get('/health')

    assert response.status_code == 200
    assert response.json() == {
        'status': 'ok',
        'service': 'catalog'
    }


def test_get_products_returns_list(client, monkeypatch):
    async def mock_list_products(*args, **kwargs):
        return []

    monkeypatch.setattr(
        product_service,
        'list_products',
        mock_list_products
    )

    response = client.get('/products')

    assert response.status_code == 200
    assert response.json() == []


@pytest.mark.parametrize(
    'params',
    [
        {'page': 0},
        {'page': -1},
        {'page_size': 0},
        {'page_size': 101},
        {'min_price': -1},
        {'max_price': -1},
    ]
)
def test_products_reject_invalid_query_params(client, params):
    response = client.get('/products', params=params)

    assert response.status_code == 422


def test_products_reject_invalid_price_range(client):
    response = client.get(
        '/products',
        params={
            'min_price': 100,
            'max_price': 50
        }
    )

    assert response.status_code == 422
    assert response.json()['detail'] == 'Invalid price range'


def test_products_reject_invalid_category_uuid(client):
    response = client.get(
        '/products',
        params={'category_id': 'invalid-uuid'}
    )

    assert response.status_code == 422


def test_get_categories_returns_list(client, monkeypatch):
    async def mock_list_categories(*args, **kwargs):
        return []

    monkeypatch.setattr(
        category_service,
        'list_categories',
        mock_list_categories
    )

    response = client.get('/categories')

    assert response.status_code == 200
    assert response.json() == []


def test_create_product_requires_authentication(client):
    response = client.post('/products/')

    assert response.status_code == 401


def test_create_category_requires_authentication(client):
    response = client.post('/categories/')

    assert response.status_code == 401


def test_delete_product_requires_authentication(client):
    response = client.delete(
        '/products/00000000-0000-0000-0000-000000000001'
    )

    assert response.status_code == 401


def test_update_category_requires_authentication(client):
    response = client.patch(
        '/categories/00000000-0000-0000-0000-000000000001'
    )

    assert response.status_code == 401
