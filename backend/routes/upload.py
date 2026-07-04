import os
import uuid
from pathlib import Path

import mysql.connector
from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from database import get_connection
from services.pdf_service import extract_pdf_text, split_text
from services.vector_service import upsert_chunks

router = APIRouter(prefix="/upload", tags=["Upload"])

BASE_DIR = Path(__file__).resolve().parent.parent
UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


def get_or_create_subject(cursor, subject_name: str) -> int:
    cursor.execute("SELECT id FROM subjects WHERE name = %s", (subject_name,))
    subject = cursor.fetchone()
    if subject:
        return subject[0]

    cursor.execute("INSERT INTO subjects (name) VALUES (%s)", (subject_name,))
    return cursor.lastrowid


@router.post("/")
async def upload_pdf(
    file: UploadFile = File(...),
    subject_name: str = Form("General"),
):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed.")

    safe_name = Path(file.filename).name.replace(" ", "_")
    saved_name = f"{uuid.uuid4().hex}_{safe_name}"
    saved_path = UPLOAD_DIR / saved_name

    try:
        content = await file.read()
        saved_path.write_bytes(content)

        text = extract_pdf_text(saved_path)
        chunks = split_text(text)
        if not chunks:
            raise HTTPException(status_code=400, detail="No readable text found in this PDF.")

        conn = get_connection()
        cursor = conn.cursor()
        try:
            subject_id = get_or_create_subject(cursor, subject_name.strip() or "General")
            cursor.execute(
                """
                INSERT INTO documents (subject_id, original_filename, stored_filename, file_path, total_chunks)
                VALUES (%s, %s, %s, %s, %s)
                """,
                (subject_id, file.filename, saved_name, str(saved_path), len(chunks)),
            )
            document_id = cursor.lastrowid

            chunk_records = []
            for index, chunk_text in enumerate(chunks):
                cursor.execute(
                    """
                    INSERT INTO document_chunks (document_id, chunk_index, chunk_text)
                    VALUES (%s, %s, %s)
                    """,
                    (document_id, index, chunk_text),
                )
                chunk_records.append(
                    {
                        "chunk_id": cursor.lastrowid,
                        "document_id": document_id,
                        "chunk_index": index,
                        "text": chunk_text,
                        "filename": file.filename,
                        "subject": subject_name,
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
        raise
    except mysql.connector.Error as exc:
        raise HTTPException(status_code=500, detail=f"Database error: {exc}") from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
