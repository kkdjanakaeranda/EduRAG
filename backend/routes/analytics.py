from fastapi import APIRouter, HTTPException

from database import fetch_all, fetch_one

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
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/recent-questions")
def recent_questions(limit: int = 10):
    try:
        return fetch_all(
            """
            SELECT q.id, q.question_text, q.created_at, d.original_filename, a.answer_mode, a.confidence_score
            FROM questions q
            LEFT JOIN documents d ON q.document_id = d.id
            LEFT JOIN answers a ON a.question_id = q.id
            ORDER BY q.created_at DESC
            LIMIT %s
            """,
            (limit,),
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/low-confidence")
def low_confidence():
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute("""
        SELECT 
            q.question_text,
            a.answer_text,
            a.confidence_score
        FROM answers a
        JOIN questions q ON a.question_id = q.question_id
        WHERE a.confidence_score < 0.5
        ORDER BY a.confidence_score ASC
        LIMIT 10
    """)

    result = cursor.fetchall()

    cursor.close()
    conn.close()

    return result
