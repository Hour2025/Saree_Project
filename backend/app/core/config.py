import secrets
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        env_ignore_empty=True,
        extra="ignore",
    )

    APP_NAME: str = "Saree Intelligent Highway Payment System"
    APP_ENV: str = "production"
    FRONTEND_URL: str = "http://localhost:5173"
    DATABASE_URL: str = f"sqlite:///{(BACKEND_DIR / 'saree.db').as_posix()}"
    SECRET_KEY: str = Field(default_factory=lambda: secrets.token_urlsafe(48), repr=False)
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=60, gt=0)
    CONFIDENCE_THRESHOLD: float = Field(default=0.80, ge=0.0, le=1.0)
    DUPLICATE_COOLDOWN_MINUTES: int = Field(default=5, ge=0)
    MAX_UPLOAD_SIZE_BYTES: int = Field(default=10 * 1024 * 1024, gt=0)
    MAX_IMAGE_PIXELS: int = Field(default=25_000_000, gt=0)
    STORAGE_DIR: Path = BACKEND_DIR / "storage"


settings = Settings()
for directory in ("vehicle_images", "plate_images", "recognition_results"):
    (settings.STORAGE_DIR / directory).mkdir(parents=True, exist_ok=True)
