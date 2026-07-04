from fastapi import FastAPI
from database import get_db_connection

app = FastAPI()

@app.get("/")
def home():
    return {"message": "EduRAG+ backend running"}

@app.get("/test-db")
def test_db():
    try:
        conn = get_db_connection()
        conn.close()
        return {"status": "success", "message": "Database connected"}
    except Exception as e:
        return {"status": "error", "message": str(e)}