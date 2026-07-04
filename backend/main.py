from fastapi import FastAPI
from database import get_connection

app = FastAPI(
    title="EduRAG+ API",
    version="1.0.0"
)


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

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT DATABASE();")
    database = cursor.fetchone()

    cursor.close()
    conn.close()

    return {
        "connected": True,
        "database": database[0]
    }