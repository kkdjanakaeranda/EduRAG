import os

from dotenv import load_dotenv
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_openai import OpenAIEmbeddings
from pinecone import Pinecone, ServerlessSpec

load_dotenv()


def get_embedding_provider():
    provider = os.getenv("EMBEDDING_PROVIDER", "openai").lower()
    if provider == "huggingface":
        return HuggingFaceEmbeddings(model_name=os.getenv("HF_EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2"))
    return OpenAIEmbeddings(model=os.getenv("OPENAI_EMBEDDING_MODEL", "text-embedding-3-small"))


def embedding_dimension() -> int:
    provider = os.getenv("EMBEDDING_PROVIDER", "openai").lower()
    if provider == "huggingface":
        return int(os.getenv("PINECONE_DIMENSION", "384"))
    return int(os.getenv("PINECONE_DIMENSION", "1536"))


def get_pinecone_index():
    api_key = os.getenv("PINECONE_API_KEY")
    index_name = os.getenv("PINECONE_INDEX_NAME", "edurag-plus")
    if not api_key:
        raise RuntimeError("PINECONE_API_KEY is missing in .env")

    pc = Pinecone(api_key=api_key)
    existing_indexes = []
    for index in pc.list_indexes():
        if hasattr(index, "name"):
            existing_indexes.append(index.name)
        else:
            existing_indexes.append(index.get("name"))

    if index_name not in existing_indexes:
        pc.create_index(
            name=index_name,
            dimension=embedding_dimension(),
            metric="cosine",
            spec=ServerlessSpec(
                cloud=os.getenv("PINECONE_CLOUD", "aws"),
                region=os.getenv("PINECONE_REGION", "us-east-1"),
            ),
        )

    return pc.Index(index_name)


def upsert_chunks(chunks: list[dict]) -> None:
    if not chunks:
        return

    embeddings = get_embedding_provider()
    index = get_pinecone_index()
    texts = [item["text"] for item in chunks]
    vectors = embeddings.embed_documents(texts)

    records = []
    for item, vector in zip(chunks, vectors):
        records.append(
            {
                "id": f"chunk-{item['chunk_id']}",
                "values": vector,
                "metadata": {
                    "chunk_id": item["chunk_id"],
                    "document_id": item["document_id"],
                    "chunk_index": item["chunk_index"],
                    "text": item["text"],
                    "filename": item["filename"],
                    "subject": item["subject"],
                },
            }
        )

    index.upsert(vectors=records)


def search_chunks(
    question: str,
    document_id: int | None = None,
    document_ids: list[int] | None = None,
    top_k: int = 5,
) -> list[dict]:
    embeddings = get_embedding_provider()
    index = get_pinecone_index()
    query_vector = embeddings.embed_query(question)

    pinecone_filter = None
    if document_id is not None:
        pinecone_filter = {"document_id": {"$eq": document_id}}
    elif document_ids is not None:
        if len(document_ids) == 1:
            pinecone_filter = {"document_id": {"$eq": document_ids[0]}}
        elif len(document_ids) > 1:
            pinecone_filter = {"document_id": {"$in": document_ids}}
        else:
            pinecone_filter = {"document_id": {"$eq": -1}}

    results = index.query(
        vector=query_vector,
        top_k=top_k,
        include_metadata=True,
        filter=pinecone_filter,
    )

    raw_matches = getattr(results, "matches", None) or results.get("matches", [])

    matches = []
    for match in raw_matches:
        metadata = getattr(match, "metadata", None) or match.get("metadata", {})
        score = getattr(match, "score", None)
        if score is None:
            score = match.get("score", 0)
        matches.append(
            {
                "chunk_id": metadata.get("chunk_id"),
                "document_id": metadata.get("document_id"),
                "chunk_index": metadata.get("chunk_index"),
                "text": metadata.get("text", ""),
                "filename": metadata.get("filename"),
                "score": float(score),
            }
        )
    return matches
