from fastapi import APIRouter, HTTPException
import mysql.connector
from pydantic import BaseModel, Field

from database import get_connection
from error_handlers import log_and_raise
from services.confidence_service import calculate_confidence
from services.rag_service import generate_answer
from services.vector_service import search_chunks

router = APIRouter(prefix="/ask", tags=["Ask"])

ANSWER_MODES = {"definition", "short_note", "essay", "2_marks", "5_marks", "10_marks"}


class AskRequest(BaseModel):
    question: str = Field(..., min_length=3)
    answer_mode: str = Field("short_note")
    document_id: int | None = None
    session_id: int | None = None


def document_exists(document_id: int) -> bool:
    conn = get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT document_id FROM documents WHERE document_id = %s", (document_id,))
        return cursor.fetchone() is not None
    finally:
        cursor.close()
        conn.close()


@router.post("/")
def ask_question(request: AskRequest):
    if request.answer_mode not in ANSWER_MODES:
        raise HTTPException(
            status_code=400,
            detail={
                "type": "invalid_answer_mode",
                "message": f"answer_mode must be one of: {', '.join(sorted(ANSWER_MODES))}",
                "details": {"answer_mode": request.answer_mode},
            },
        )

    try:
        if request.document_id is not None and not document_exists(request.document_id):
            raise HTTPException(
                status_code=404,
                detail={
                    "type": "document_not_found",
                    "message": "The requested document_id does not exist.",
                    "details": {"document_id": request.document_id},
                },
            )

        document_ids = None
        if request.document_id is None and request.session_id is not None:
            conn = get_connection()
            cursor = conn.cursor()
            try:
                cursor.execute(
                    "SELECT document_id FROM documents WHERE session_id = %s",
                    (request.session_id,),
                )
                rows = cursor.fetchall()
                document_ids = [row[0] for row in rows]
            finally:
                cursor.close()
                conn.close()

            if not document_ids:
                raise HTTPException(
                    status_code=400,
                    detail={
                        "type": "no_documents_in_session",
                        "message": "No documents have been uploaded to this session yet.",
                        "details": {"session_id": request.session_id},
                    },
                )

        matches = search_chunks(
            question=request.question,
            document_id=request.document_id,
            document_ids=document_ids,
            top_k=5,
        )
        if not matches:
            raise HTTPException(
                status_code=404,
                detail={
                    "type": "no_relevant_content",
                    "message": "No relevant lecture content was found.",
                    "details": {
                        "document_id": request.document_id,
                        "session_id": request.session_id,
                    },
                },
            )

        answer = generate_answer(
            question=request.question,
            answer_mode=request.answer_mode,
            retrieved_chunks=matches,
        )
        confidence = calculate_confidence(matches)

        conn = get_connection()
        cursor = conn.cursor()
        session_name_updated = None
        try:
            cursor.execute(
                "INSERT INTO questions (session_id, question_text, answer_mode) VALUES (%s, %s, %s)",
                (request.session_id, request.question, request.answer_mode),
            )
            question_id = cursor.lastrowid

            cursor.execute(
                """
                INSERT INTO answers (question_id, answer_text, confidence_score)
                VALUES (%s, %s, %s)
                """,
                (question_id, answer, confidence),
            )
            answer_id = cursor.lastrowid

            cursor.execute(
                """
                INSERT INTO confidence_metrics (answer_id, confidence_score, reason)
                VALUES (%s, %s, %s)
                """,
                (answer_id, confidence, "Based on Pinecone similarity scores for retrieved chunks."),
            )
            
            # Auto-naming logic
            if request.session_id is not None:
                cursor.execute("SELECT session_name FROM sessions WHERE session_id = %s", (request.session_id,))
                row = cursor.fetchone()
                if row and row[0] == "New Chat":
                    from services.rag_service import generate_chat_title
                    new_title = generate_chat_title(request.question)
                    cursor.execute("UPDATE sessions SET session_name = %s WHERE session_id = %s", (new_title, request.session_id))
                    session_name_updated = new_title

            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            cursor.close()
            conn.close()

        return {
            "question_id": question_id,
            "answer_id": answer_id,
            "answer": answer,
            "answer_mode": request.answer_mode,
            "confidence_score": confidence,
            "sources": matches,
            "session_name": session_name_updated,
        }
    except HTTPException:
        raise
    except mysql.connector.Error as exc:
        log_and_raise(
            exc,
            status_code=500,
            error_type="database_error",
            message="The question and answer could not be saved to the database.",
        )
    except Exception as exc:
        log_and_raise(
            exc,
            status_code=502,
            error_type="answer_generation_error",
            message="The answer could not be generated from the configured AI services.",
        )
