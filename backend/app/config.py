
import os
from dotenv import load_dotenv

load_dotenv()


class Settings:
    APP_NAME = "ResumeAudit"
    DATABASE_URL = os.getenv(
        "DATABASE_URL",
        "sqlite:///./resume_audit.db"
    )

    JWT_SECRET_KEY = os.getenv(
        "JWT_SECRET_KEY",
        "development-only-change-this-secret"
    )

    JWT_ALGORITHM = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24

    UPLOAD_DIR = "uploads"
    REPORT_DIR = "reports"

    MAX_FILE_SIZE = 10 * 1024 * 1024


settings = Settings()
