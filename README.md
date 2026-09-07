# EduRAG+ | AI Academic Assistant

EduRAG+ is an AI academic assistant system built for students and educators. Users can upload lecture PDFs, ask exam-focused questions, receive answers grounded in uploaded materials with citation sources, and view analytical insights.

---

## Features

- **Lecture PDF Ingestion**: Extract PDF text, split into semantic chunks with LangChain splitters, and store vector embeddings in Pinecone.
- **RAG Question Answering**: Generate answers strictly grounded in uploaded notes using OpenAI or HuggingFace embeddings + LLM.
- **Answer Modes**: Tailor generated answers for 2 Marks, 5 Marks, 10 Marks, Short Note, Definition, or Essay formats.
- **Context Citations**: View source PDF filenames, chunk indices, and match similarity percentages.
- **Modern React UI**: Built with React, Vite, Tailwind CSS, Lucide Icons, and React Markdown for response formatting.
- **Session Management**: Create, switch, search, and delete chat conversations with MySQL persistence.
- **Analytics Dashboard**: Monitor uploaded documents count, total questions asked, recent queries, and low-confidence answer alerts.

---

## Project Structure

```text
EduRAG/
├── backend/
│   ├── main.py                  # FastAPI entry point (app = FastAPI())
│   ├── database.py              # MySQL database connection pool
│   ├── models.py                # Pydantic data schemas
│   ├── error_handlers.py        # Exception handling middleware
│   ├── migrate.py               # Schema migration scripts
│   ├── requirements.txt         # Python dependencies
│   ├── .env.example             # Environment template
│   ├── routes/
│   │   ├── upload.py            # POST /upload/
│   │   ├── ask.py               # POST /ask/
│   │   ├── analytics.py         # GET /analytics/
│   │   └── sessions.py          # CRUD /sessions/
│   ├── services/
│   │   ├── pdf_service.py       # PDF text extraction
│   │   ├── vector_service.py    # Pinecone vector indexing & retrieval
│   │   ├── rag_service.py       # RAG prompt generation & LLM invocation
│   │   └── confidence_service.py# Confidence scoring logic
│   └── uploads/                 # Local PDF file storage
│
├── frontend/
│   ├── index.html               # Vite HTML entry point
│   ├── package.json             # React & Vite dependencies
│   ├── vite.config.js           # Vite dev server & proxy settings
│   ├── tailwind.config.js       # Tailwind CSS theme configuration
│   ├── postcss.config.js        # PostCSS configuration
│   ├── src/
│   │   ├── main.jsx             # React DOM root entry point
│   │   ├── App.jsx              # Main SPA application shell
│   │   ├── index.css            # Tailwind directives & custom scrollbars
│   │   ├── services/
│   │   │   └── api.js           # Fetch API client for backend
│   │   └── components/
│   │       ├── Navbar.jsx       # Header & navigation bar
│   │       ├── Sidebar.jsx      # Session history & search sidebar
│   │       ├── ChatMessage.jsx  # Markdown message bubbles & copy action
│   │       ├── ChatInput.jsx    # Input bar, mode selector & PDF picker
│   │       ├── CitationBox.jsx  # Collapsible RAG context sources
│   │       └── AnalyticsView.jsx# Analytics dashboard
│   └── legacy/                  # Static legacy HTML/CSS/JS files
│
└── database_schema.sql          # MySQL database schema definition
```

---

## Local Deployment Guide

### Prerequisites

Ensure you have the following installed on your local machine:
- **Python 3.10+**
- **Node.js 18+** & **npm 9+**
- **MySQL Server** (Running locally or via phpMyAdmin / XAMPP)

---

### Step 1: Initialize Database

1. Open your MySQL client (MySQL CLI, phpMyAdmin, or MySQL Workbench).
2. Execute `database_schema.sql` to create the `edurag_plus` database and required tables:

```sql
SOURCE C:/Users/DELL/projectsNew/EduRAG/database_schema.sql;
```

---

### Step 2: Configure & Run Backend

1. Navigate to the `backend` folder:
   ```cmd
   cd backend
   ```

2. Create a `.env` file from the template:
   ```cmd
   copy .env.example .env
   ```

3. Edit `backend/.env` and specify your credentials:
   ```env
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=edurag_plus

   OPENAI_API_KEY=your_openai_api_key
   PINECONE_API_KEY=your_pinecone_api_key
   PINECONE_INDEX_NAME=edurag-plus
   EMBEDDING_PROVIDER=openai
   PINECONE_DIMENSION=1536
   ```

4. Create and activate a Python virtual environment:
   ```cmd
   python -m venv venv
   venv\Scripts\activate
   ```

5. Install dependencies:
   ```cmd
   pip install -r requirements.txt
   ```

6. Start the FastAPI server:
   ```cmd
   uvicorn main:app --reload
   ```

   > [!IMPORTANT]
   > Run `uvicorn main:app --reload` (NOT `uvicorn app.main:app`). `main.py` is directly in the `backend/` directory root.

   Backend endpoints will be live at **`http://127.0.0.1:8000`**. You can verify server status at:
   - Health check: `http://127.0.0.1:8000/health`
   - Interactive Swagger API docs: `http://127.0.0.1:8000/docs`

---

### Step 3: Configure & Run Frontend

1. Open a new terminal and navigate to the `frontend` folder:
   ```cmd
   cd frontend
   ```

2. Install Node dependencies:
   ```cmd
   npm install
   ```

3. Start the Vite development server:
   ```cmd
   npm run dev
   ```

4. Open your browser and go to:
   ```text
   http://127.0.0.1:5173
   ```

---

### Step 4: Build for Production Deployment

To build optimized static assets for production deployment:

```cmd
cd frontend
npm run build
```

To preview the production build locally:

```cmd
npm run preview
```

---

## API Endpoints Summary

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Server health check |
| `GET` | `/sessions/` | List all chat sessions |
| `POST` | `/sessions/` | Create new chat session |
| `DELETE` | `/sessions/{id}` | Delete chat session and its history |
| `GET` | `/sessions/{id}/history` | Fetch QA chat history for a session |
| `GET` | `/sessions/{id}/documents` | Fetch attached PDF notes for a session |
| `POST` | `/upload/` | Upload & index PDF notes (`file`, `session_id`, `subject_name`) |
| `POST` | `/ask/` | Ask a RAG question (`question`, `session_id`, `answer_mode`) |
| `GET` | `/analytics/summary` | Total uploaded documents & questions count |
| `GET` | `/analytics/recent-questions` | List of recent questions asked |
| `GET` | `/analytics/low-confidence` | List of low-confidence answers for review |

---

## Troubleshooting & FAQs

### 1. `ModuleNotFoundError: No module named 'app'`
- **Cause**: Running `uvicorn app.main:app --reload` assumes an `app/` folder package exists.
- **Solution**: Run `uvicorn main:app --reload` from inside the `backend` directory.

### 2. `Error: listen EACCES: permission denied ::1:3000`
- **Cause**: Windows reserved port conflicts or IPv6 (`::1`) binding restrictions on port 3000.
- **Solution**: `vite.config.js` is pre-configured to bind explicitly to IPv4 (`127.0.0.1`) on port `5173`. Run `npm run dev` in `frontend/`.

---

## License

MIT License. Designed for academic and educational projects.
