from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# backend/ folder, so the default DB path doesn't depend on where uvicorn is launched from
BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    """Central place to override app configuration via env vars or a .env file."""

    database_url: str = f"sqlite:///{BASE_DIR / 'applications.db'}"
    cors_allowed_origins: list[str] = ["http://localhost:5173"]

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")


settings = Settings()
