EduRAG+ is a beginner-friendly MVP for an AI academic assistant. Students can upload lecture PDFs, ask exam-focused questions, receive answers grounded in uploaded lecture content, and store question/answer history in MySQL.

## Features

- Upload lecture PDFs
- Save uploaded files in `backend/uploads/`
- Store document, question, answer, and confidence data in MySQL
- Extract PDF text with `pypdf`
- Split text into chunks with LangChain text splitters
- Generate embeddings with OpenAI or HuggingFace
- Store and retrieve chunks with Pinecone
- Generate answers using an LLM from retrieved lecture content only
- Support answer modes: definition, short note, essay, 2 marks, 5 marks, 10 marks
- Simple analytics for uploaded documents, questions, recent questions, and low-confidence answers

## Project Structure

```text
backend/
  main.py
  database.py
  requirements.txt
  .env.example
  routes/
    upload.py
    ask.py
    analytics.py
  services/
    pdf_service.py
    vector_service.py
    rag_service.py
    confidence_service.py
  uploads/

frontend/
  index.html
  upload.html
  ask.html
  analytics.html
  style.css
  script.js

database_schema.sql
```

## 1. Create Database Tables

The database `edurag_plus` should already exist, but the schema file also creates it if needed.

Run this in MySQL:

```sql
SOURCE C:/Users/DELL/projectsNew/EduRAG/database_schema.sql;
```

Or open `database_schema.sql` in phpMyAdmin / MySQL Workbench and run it.

## 2. Configure Environment Variables

Copy the example file:

```bash
cd backend
copy .env.example .env
```

Then edit `backend/.env` and add your own values:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=edurag_plus

OPENAI_API_KEY=your_openai_api_key_here
PINECONE_API_KEY=your_pinecone_api_key_here
PINECONE_INDEX_NAME=edurag-plus
```

For the simplest MVP setup, keep:

```env
EMBEDDING_PROVIDER=openai
PINECONE_DIMENSION=1536
```

If you change to HuggingFace embeddings, use:

```env
EMBEDDING_PROVIDER=huggingface
PINECONE_DIMENSION=384
```

Create a new Pinecone index or let the app create one automatically. The index dimension must match the embedding provider.

## 3. Run Backend

```bash
cd backend
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Backend runs at:

```text
http://127.0.0.1:8000
```

Useful API pages:

```text
http://127.0.0.1:8000/docs
http://127.0.0.1:8000/health
http://127.0.0.1:8000/test-db
```

## 4. Run Frontend

Open this file in your browser:

```text
frontend/index.html
```

The frontend expects the backend at:

```text
http://127.0.0.1:8000
```

## API Endpoints

### Upload PDF

```text
POST /upload/
```

Form fields:

- `file`: PDF file
- `subject_name`: subject name

### Ask Question

```text
POST /ask/
```

JSON body:

```json
{
  "question": "Define normalization.",
  "answer_mode": "short_note",
  "document_id": 1
}
```

`document_id` is optional. Leave it empty to search across uploaded notes.

### Analytics

```text
GET /analytics/summary
GET /analytics/recent-questions
GET /analytics/low-confidence
```

## Notes

- Authentication is intentionally out of scope for this MVP.
- Uploaded PDFs are ignored by Git, but the `backend/uploads/` folder is kept with `.gitkeep`.
- Real API keys should only be placed in `backend/.env`, never in `.env.example`.
