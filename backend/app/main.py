from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os
from dotenv import load_dotenv

# تحميل الإعدادات من ملف .env
load_dotenv()

APP_NAME = os.getenv("APP_NAME", "Saree Intelligent Highway Payment System")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")

app = FastAPI(
    title=APP_NAME,
    description="الواجهة البرمجية (REST API) لنظام سريع للدفع الإلكتروني الذكي على الطرق السريعة",
    version="0.1.0",
)

# السماح للـ Frontend (React / Vite) إنه يكلم الـ Backend بدون مشاكل CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        FRONTEND_URL,
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["System"])
def read_root():
    """نقطة ترحيبية للتأكد إن السيرفر شغال."""
    return {
        "project": "Saree' (سريع)",
        "message": "مرحباً بك في نظام سريع للدفع الإلكتروني الذكي على الطرق السريعة",
        "docs_url": "/docs",
    }


@app.get("/api/health", tags=["System"])
def health_check():
    """فحص حالة السيرفر (Health Check)."""
    return {
        "status": "healthy",
        "service": "saree-backend",
        "version": "0.1.0",
    }