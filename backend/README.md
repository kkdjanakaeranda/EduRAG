# EduRAG+ FastAPI Backend

Python FastAPI backend for EduRAG+ providing RAG (Retrieval-Augmented Generation), document indexing, chat sessions, and analytics APIs.

## Getting Started

### 1. Configure Environment
Copy `.env.example` to `.env`:
```cmd
copy .env.example .env
```
Fill in your database and API keys (`OPENAI_API_KEY`, `PINECONE_API_KEY`, `DB_PASSWORD`).

### 2. Activate Virtual Environment & Install Dependencies
```cmd
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Start Backend Server
```cmd
uvicorn main:app --reload
```

> [!IMPORTANT]
> Always run `uvicorn main:app --reload` (NOT `uvicorn app.main:app`). `main.py` is in the `backend/` root directory.

Server runs at **`http://127.0.0.1:8000`**.

## Useful Links
- Health Check: `http://127.0.0.1:8000/health`
- Database Test: `http://127.0.0.1:8000/test-db`
- Interactive Swagger Docs: `http://127.0.0.1:8000/docs`
