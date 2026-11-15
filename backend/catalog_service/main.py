
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.db.database import engine, redis_client
from app.routers import categories, images, products


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    await redis_client.aclose()
    await engine.dispose()


app = FastAPI(
    title='Socksy Catalog Service',
    version='1.0.0',
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url],
    allow_credentials=True,
    allow_methods=['GET', 'POST', 'PATCH', 'DELETE'],
    allow_headers=['Authorization', 'Content-Type']
)

Path(settings.media_dir).mkdir(parents=True, exist_ok=True)
app.mount(
    '/media',
    StaticFiles(directory=settings.media_dir),
    name='media'
)

app.include_router(categories.router)
app.include_router(products.router)
app.include_router(images.router)


@app.get('/health')
async def health():
    return {'status': 'ok', 'service': 'catalog'}
