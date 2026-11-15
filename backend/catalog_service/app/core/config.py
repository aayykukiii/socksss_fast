
import os
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str
    redis_url: str = 'redis://:socksy_redis_password@localhost:6379/1'
    jwt_secret_key: str
    jwt_algorithm: str = 'HS256'
    media_dir: str = str(Path(__file__).resolve().parents[3] / 'media')
    max_image_size: int = 5 * 1024 * 1024
    frontend_url: str = 'http://localhost:5173'

    model_config = SettingsConfigDict(extra='ignore', env_file='../../.env', env_file_encoding='utf-8')


settings = Settings()
