import os

from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

MODE_INSTRUCTIONS = {
    "definition": "Give a clear definition in 2 to 4 sentences.",
    "short_note": "Write a short note with the key points.",
    "essay": "Write a structured essay-style answer with an introduction, body, and conclusion.",
    "2_marks": "Answer like a 2-mark exam response. Be direct and concise.",
    "5_marks": "Answer like a 5-mark exam response with several important points.",
    "10_marks": "Answer like a 10-mark exam response with headings and enough detail.",
}


def build_context(retrieved_chunks: list[dict]) -> str:
    return "\n\n".join(
        f"Source chunk {item.get('chunk_index')} from {item.get('filename')}:\n{item.get('text')}"
        for item in retrieved_chunks
    )


def generate_answer(question: str, answer_mode: str, retrieved_chunks: list[dict]) -> str:
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        raise RuntimeError("OPENAI_API_KEY is missing in .env")

    context = build_context(retrieved_chunks)
    client = OpenAI(api_key=api_key)

    prompt = f"""
You are EduRAG+, an academic assistant for exam preparation.

Use only the lecture content below. If the answer is not available in the content,
say: "The uploaded lecture notes do not contain enough information to answer this."

Answer mode: {answer_mode}
Mode instruction: {MODE_INSTRUCTIONS[answer_mode]}

Lecture content:
{context}

Student question:
{question}
"""

    response = client.chat.completions.create(
        model=os.getenv("OPENAI_CHAT_MODEL", "gpt-4o-mini"),
        messages=[
            {"role": "system", "content": "Answer only from the provided lecture content."},
            {"role": "user", "content": prompt},
        ],
        temperature=0.2,
    )
    return response.choices[0].message.content.strip()
