import os

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = 'Socksy Auth Service'
    database_url: str
    jwt_secret_key: str
    jwt_algorithm: str = 'HS256'
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7
    google_client_id: str = ''
    google_client_secret: str = ''
    google_redirect_uri: str = 'http://localhost:8001/auth/google/callback'
    frontend_url: str = 'http://localhost:5173'

    model_config = SettingsConfigDict(
        env_file='.env',
        env_prefix='AUTH_',
        extra='ignore'
    )


settings = Settings()