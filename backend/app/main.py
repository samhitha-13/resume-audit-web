
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import Base, engine
from app import models

from app.routes.auth import router as auth_router
from app.routes.resume import router as resume_router


os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(settings.REPORT_DIR, exist_ok=True)

# Create database tables when the application starts.
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="ResumeAudit API",
    description="AI-powered resume intelligence platform",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(
    auth_router,
    prefix="/api/auth",
    tags=["Authentication"]
)

app.include_router(
    resume_router,
    prefix="/api/resumes",
    tags=["Resume Analysis"]
)


@app.get("/")
def home():
    return {
        "message": "Welcome to ResumeAudit API!",
        "status": "running",
        "version": "2.0.0"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "database": "configured"
    }
