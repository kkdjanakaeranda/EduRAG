import mysql.connector
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from database import get_connection, fetch_all, fetch_one
from error_handlers import log_and_raise

router = APIRouter(prefix="/sessions", tags=["Sessions"])


class CreateSessionRequest(BaseModel):
    session_name: str = Field(..., min_length=1, max_length=150)


class UpdateSessionRequest(BaseModel):
    session_name: str = Field(..., min_length=1, max_length=150)


@router.post("/")
def create_session(request: CreateSessionRequest):
    try:
        conn = get_connection()
        cursor = conn.cursor()
        try:
            cursor.execute(
                "INSERT INTO sessions (session_name) VALUES (%s)",
                (request.session_name.strip(),),
            )
            session_id = cursor.lastrowid
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            cursor.close()
            conn.close()

        return {
            "session_id": session_id,
            "session_name": request.session_name.strip(),
            "message": "Session created successfully."
        }
    except mysql.connector.Error as exc:
        log_and_raise(
            exc,
            status_code=500,
            error_type="database_error",
            message="The session could not be created in the database.",
        )
    except Exception as exc:
        log_and_raise(
            exc,
            status_code=500,
            error_type="session_creation_error",
            message="An unexpected error occurred while creating the session.",
        )


@router.get("/")
def list_sessions():
    try:
        return fetch_all("SELECT session_id, session_name, created_at FROM sessions ORDER BY created_at DESC")
    except mysql.connector.Error as exc:
        log_and_raise(
            exc,
            status_code=500,
            error_type="database_error",
            message="Could not retrieve sessions from the database.",
        )


@router.get("/{session_id}/history")
def get_session_history(session_id: int):
    try:
        # Verify session exists
        session = fetch_one("SELECT session_id FROM sessions WHERE session_id = %s", (session_id,))
        if not session:
            raise HTTPException(status_code=404, detail="Session not found.")

        # Fetch questions and answers
        return fetch_all(
            """
            SELECT 
                q.question_id,
                q.question_text,
                q.answer_mode,
                q.asked_at,
                a.answer_id,
                a.answer_text,
                a.confidence_score
            FROM questions q
            LEFT JOIN answers a ON q.question_id = a.question_id
            WHERE q.session_id = %s
            ORDER BY q.asked_at ASC
            """,
            (session_id,),
        )
    except HTTPException:
        raise
    except mysql.connector.Error as exc:
        log_and_raise(
            exc,
            status_code=500,
            error_type="database_error",
            message="Could not retrieve session history from the database.",
        )


@router.get("/{session_id}/documents")
def get_session_documents(session_id: int):
    try:
        session = fetch_one("SELECT session_id FROM sessions WHERE session_id = %s", (session_id,))
        if not session:
            raise HTTPException(status_code=404, detail="Session not found.")

        return fetch_all(
            """
            SELECT document_id, file_name, uploaded_at 
            FROM documents 
            WHERE session_id = %s 
            ORDER BY uploaded_at DESC
            """,
            (session_id,),
        )
    except HTTPException:
        raise
    except mysql.connector.Error as exc:
        log_and_raise(
            exc,
            status_code=500,
            error_type="database_error",
            message="Could not retrieve session documents from the database.",
        )


@router.delete("/{session_id}")
def delete_session(session_id: int):
    try:
        # Check if session exists
        session = fetch_one("SELECT session_id FROM sessions WHERE session_id = %s", (session_id,))
        if not session:
            raise HTTPException(status_code=404, detail="Session not found.")

        conn = get_connection()
        cursor = conn.cursor()
        try:
            cursor.execute("DELETE FROM sessions WHERE session_id = %s", (session_id,))
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            cursor.close()
            conn.close()

        return {"message": "Session deleted successfully."}
    except HTTPException:
        raise
    except mysql.connector.Error as exc:
        log_and_raise(
            exc,
            status_code=500,
            error_type="database_error",
            message="Could not delete the session from the database.",
        )


@router.patch("/{session_id}")
def update_session(session_id: int, request: UpdateSessionRequest):
    try:
        session = fetch_one("SELECT session_id FROM sessions WHERE session_id = %s", (session_id,))
        if not session:
            raise HTTPException(status_code=404, detail="Session not found.")

        conn = get_connection()
        cursor = conn.cursor()
        try:
            cursor.execute(
                "UPDATE sessions SET session_name = %s WHERE session_id = %s",
                (request.session_name.strip(), session_id),
            )
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            cursor.close()
            conn.close()

        return {"message": "Session name updated successfully."}
    except HTTPException:
        raise
    except mysql.connector.Error as exc:
        log_and_raise(
            exc,
            status_code=500,
            error_type="database_error",
            message="Could not update the session name in the database.",
        )
