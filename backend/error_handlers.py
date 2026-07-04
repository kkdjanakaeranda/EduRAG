import logging
from typing import Any

from fastapi import HTTPException

logger = logging.getLogger("edurag")


def log_and_raise(
    exc: Exception,
    *,
    status_code: int,
    error_type: str,
    message: str,
    details: Any | None = None,
) -> None:
    """Log a traceback and raise a structured HTTP error for API clients."""
    logger.exception("%s: %s", error_type, message)
    raise HTTPException(
        status_code=status_code,
        detail={
            "type": error_type,
            "message": message,
            "details": details or str(exc),
        },
    ) from exc
