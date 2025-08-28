from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # Database
    database_url: str = "postgresql://username:password@localhost:5432/bridgehub"

    # JWT
    secret_key: str = "your-secret-key-here"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    # App
    debug: bool = True
    allowed_hosts: str = "localhost,127.0.0.1"

    class Config:
        env_file = ".env"


settings = Settings()
