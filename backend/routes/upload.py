import uuid
from pathlib import Path

import mysql.connector
from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from database import get_connection
from error_handlers import log_and_raise
from services.pdf_service import extract_text_from_file, split_text
from services.vector_service import upsert_chunks

router = APIRouter(prefix="/upload", tags=["Upload"])

BASE_DIR = Path(__file__).resolve().parent.parent
UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


def get_or_create_subject(cursor, subject_name: str) -> int:
    cursor.execute("SELECT subject_id FROM subjects WHERE subject_name = %s", (subject_name,))
    subject = cursor.fetchone()
    if subject:
        return subject[0]

    cursor.execute("INSERT INTO subjects (subject_name) VALUES (%s)", (subject_name,))
    return cursor.lastrowid


@router.post("/")
async def upload_pdf(
    file: UploadFile = File(...),
    subject_name: str = Form("General"),
    session_id: int | None = Form(None),
):
    allowed_extensions = {".pdf", ".txt", ".md", ".docx"}
    file_ext = Path(file.filename).suffix.lower()
    if file_ext not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type. Allowed formats: {', '.join(allowed_extensions)}"
        )

    safe_name = Path(file.filename).name.replace(" ", "_")
    saved_name = f"{uuid.uuid4().hex}_{safe_name}"
    saved_path = UPLOAD_DIR / saved_name

    try:
        content = await file.read()
        saved_path.write_bytes(content)

        text = extract_text_from_file(saved_path)
        chunks = split_text(text)
        if not chunks:
            raise HTTPException(status_code=400, detail="No readable text found in this PDF.")

        conn = get_connection()
        cursor = conn.cursor()
        try:
            normalized_subject = subject_name.strip() or "General"
            subject_id = get_or_create_subject(cursor, normalized_subject)
            cursor.execute(
                """
                INSERT INTO documents (subject_id, session_id, file_name)
                VALUES (%s, %s, %s)
                """,
                (subject_id, session_id, file.filename),
            )
            document_id = cursor.lastrowid

            chunk_records = []
            for index, chunk_text in enumerate(chunks):
                chunk_records.append(
                    {
                        "chunk_id": f"{document_id}-{index}",
                        "document_id": document_id,
                        "chunk_index": index,
                        "text": chunk_text,
                        "filename": file.filename,
                        "subject": normalized_subject,
                    }
                )

            upsert_chunks(chunk_records)
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            cursor.close()
            conn.close()

        return {
            "message": "PDF uploaded and indexed successfully.",
            "document_id": document_id,
            "filename": file.filename,
            "chunks_created": len(chunks),
        }
    except HTTPException:
        if saved_path.exists():
            saved_path.unlink()
        raise
    except mysql.connector.Error as exc:
        if saved_path.exists():
            saved_path.unlink()
        log_and_raise(
            exc,
            status_code=500,
            error_type="database_error",
            message="The uploaded PDF could not be saved to the database.",
        )
    except Exception as exc:
        if saved_path.exists():
            saved_path.unlink()
        log_and_raise(
            exc,
            status_code=502,
            error_type="upload_processing_error",
            message="The uploaded PDF could not be processed or indexed.",
        )
