import mysql.connector
from fastapi import APIRouter, HTTPException

from database import fetch_all, fetch_one
from error_handlers import log_and_raise

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/summary")
def analytics_summary():
    try:
        documents = fetch_one("SELECT COUNT(*) AS total FROM documents")
        questions = fetch_one("SELECT COUNT(*) AS total FROM questions")
        return {
            "total_uploaded_documents": documents["total"],
            "total_questions_asked": questions["total"],
        }
    except mysql.connector.Error as exc:
        log_and_raise(
            exc,
            status_code=500,
            error_type="database_error",
            message="Analytics summary could not be loaded from the database.",
        )
    except Exception as exc:
        log_and_raise(
            exc,
            status_code=500,
            error_type="analytics_error",
            message="Analytics summary could not be loaded.",
        )


@router.get("/recent-questions")
def recent_questions(limit: int = 10):
    if limit < 1 or limit > 100:
        raise HTTPException(
            status_code=400,
            detail={
                "type": "invalid_limit",
                "message": "limit must be between 1 and 100.",
                "details": {"limit": limit},
            },
        )

    try:
        return fetch_all(
            """
            SELECT
                q.question_id AS id,
                q.question_text,
                q.asked_at AS created_at,
                (
                    SELECT GROUP_CONCAT(d.file_name SEPARATOR ', ')
                    FROM documents d
                    WHERE d.session_id = q.session_id
                ) AS original_filename,
                q.answer_mode,
                a.confidence_score
            FROM questions q
            LEFT JOIN answers a ON a.question_id = q.question_id
            ORDER BY q.asked_at DESC
            LIMIT %s
            """,
            (limit,),
        )
    except mysql.connector.Error as exc:
        log_and_raise(
            exc,
            status_code=500,
            error_type="database_error",
            message="Recent questions could not be loaded from the database.",
        )
    except Exception as exc:
        log_and_raise(
            exc,
            status_code=500,
            error_type="analytics_error",
            message="Recent questions could not be loaded.",
        )


@router.get("/low-confidence")
def low_confidence():
    try:
        return fetch_all(
            """
            SELECT
                q.question_id,
                q.question_text,
                a.answer_id,
                a.answer_text,
                q.answer_mode,
                a.confidence_score,
                q.asked_at AS created_at
            FROM answers a
            JOIN questions q ON a.question_id = q.question_id
            WHERE a.confidence_score < %s
            ORDER BY a.confidence_score ASC, q.asked_at DESC
            LIMIT %s
            """,
            (0.5, 10),
        )
    except mysql.connector.Error as exc:
        log_and_raise(
            exc,
            status_code=500,
            error_type="database_error",
            message="Low-confidence answers could not be loaded from the database.",
        )
    except Exception as exc:
        log_and_raise(
            exc,
            status_code=500,
            error_type="analytics_error",
            message="Low-confidence answers could not be loaded.",
        )
