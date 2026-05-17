from pydantic_settings import BaseSettings
from pathlib import Path

# go up to project root
BASE_DIR = Path(__file__).resolve().parents[2]
class Settings(BaseSettings):
    ASR_API_KEY: str
    DATABASE_URL: str
    ACCESS_TOKEN_SECRET: str
    REFRESH_TOKEN_SECRET: str
    ALGORITHM: str
    GEMINI_API_KEY: str

    class Config:
        env_file = BASE_DIR / ".env"

settings = Settings()