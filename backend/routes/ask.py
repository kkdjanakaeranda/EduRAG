from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from database import get_connection
from services.confidence_service import calculate_confidence
from services.rag_service import generate_answer
from services.vector_service import search_chunks

router = APIRouter(prefix="/ask", tags=["Ask"])

ANSWER_MODES = {"definition", "short_note", "essay", "2_marks", "5_marks", "10_marks"}


class AskRequest(BaseModel):
    question: str = Field(..., min_length=3)
    answer_mode: str = Field("short_note")
    document_id: int | None = None


@router.post("/")
def ask_question(request: AskRequest):
    if request.answer_mode not in ANSWER_MODES:
        raise HTTPException(
            status_code=400,
            detail=f"answer_mode must be one of: {', '.join(sorted(ANSWER_MODES))}",
        )

    try:
        matches = search_chunks(
            question=request.question,
            document_id=request.document_id,
            top_k=5,
        )
        if not matches:
            raise HTTPException(status_code=404, detail="No relevant lecture content found.")

        answer = generate_answer(
            question=request.question,
            answer_mode=request.answer_mode,
            retrieved_chunks=matches,
        )
        confidence = calculate_confidence(matches)

        conn = get_connection()
        cursor = conn.cursor()
        try:
            cursor.execute(
                "INSERT INTO questions (document_id, question_text) VALUES (%s, %s)",
                (request.document_id, request.question),
            )
            question_id = cursor.lastrowid

            cursor.execute(
                """
                INSERT INTO answers (question_id, answer_text, answer_mode, confidence_score)
                VALUES (%s, %s, %s, %s)
                """,
                (question_id, answer, request.answer_mode, confidence),
            )
            answer_id = cursor.lastrowid

            cursor.execute(
                """
                INSERT INTO confidence_metrics (answer_id, score, explanation)
                VALUES (%s, %s, %s)
                """,
                (answer_id, confidence, "Based on Pinecone similarity scores for retrieved chunks."),
            )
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
        }
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
