def calculate_confidence(matches: list[dict]) -> float:
    """Calculate a simple confidence score from similarity results."""
    if not matches:
        return 0.0

    scores = [max(0.0, min(1.0, float(item.get("score", 0)))) for item in matches]
    best_score = max(scores)
    average_score = sum(scores) / len(scores)
    confidence = (best_score * 0.7) + (average_score * 0.3)
    return round(confidence, 2)
