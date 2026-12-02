from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.api.routes import admin, auth, driver, media, recognition
from app.core.config import settings
from app.database.connection import get_db
from app.database.init_db import init_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    description="الواجهة البرمجية (REST API) لنظام سريع للدفع الإلكتروني الذكي على الطرق السريعة",
    version="0.1.0",
    lifespan=lifespan,
)

# السماح للـ Frontend (React / Vite) إنه يكلم الـ Backend بدون مشاكل CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.FRONTEND_URL,
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for router in (auth.router, driver.router, recognition.router, media.router, admin.router):
    app.include_router(router, prefix="/api")


@app.get("/", tags=["System"])
def read_root():
    """نقطة ترحيبية للتأكد إن السيرفر شغال."""
    return {
        "project": "Saree' (سريع)",
        "message": "مرحباً بك في نظام سريع للدفع الإلكتروني الذكي على الطرق السريعة",
        "docs_url": "/docs",
    }


@app.get("/api/health", tags=["System"])
def health_check(db: Session = Depends(get_db)):
    """فحص حالة السيرفر (Health Check)."""
    try:
        db.execute(text("SELECT 1")).scalar_one()
    except SQLAlchemyError as exc:
        raise HTTPException(status_code=503, detail="Database unavailable") from exc

    return {
        "status": "healthy",
        "database": "healthy",
        "service": "saree-backend",
        "version": "0.1.0",
    }
