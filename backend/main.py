import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import get_connection
from routes import analytics, ask, upload, sessions

logging.basicConfig(level=logging.INFO)

app = FastAPI(
    title="EduRAG+ API",
    version="1.0.0",
    description="Intelligent Lecture Notes & Exam Preparation System"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(upload.router)
app.include_router(ask.router)
app.include_router(analytics.router)
app.include_router(sessions.router)


@app.get("/")
def root():
    return {
        "project": "EduRAG+",
        "status": "Running"
    }


@app.get("/health")
def health():
    return {
        "status": "OK"
    }


@app.get("/test-db")
def test_database():
    conn = None
    cursor = None

    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT DATABASE();")
        database = cursor.fetchone()
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

    return {
        "connected": True,
        "database": database[0]
    }
