
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.sessions import SessionMiddleware

from app.core.config import settings
from app.routers import auth, users


app = FastAPI(
    title=settings.app_name,
    version='1.0.0'
)

app.add_middleware(
    SessionMiddleware,
    secret_key=settings.jwt_secret_key
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url],
    allow_credentials=True,
    allow_methods=['GET', 'POST', 'PATCH', 'DELETE'],
    allow_headers=['Authorization', 'Content-Type']
)

app.include_router(auth.router)
app.include_router(users.router)


@app.get('/health')
async def health():
    return {'status': 'ok', 'service': 'auth'}