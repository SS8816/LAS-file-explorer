"""
Rate limiting service — token bucket per user per day for AI features.
"""
import logging
from datetime import date, datetime, timezone
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.ai_usage import UserAIUsage

logger = logging.getLogger(__name__)

INTERPRETATION_LIMIT = 5
CHAT_LIMIT = 10


def _get_or_create_today(db: Session, user_id: UUID) -> UserAIUsage:
    """Get today's usage row for a user, creating it if it doesn't exist."""
    today = date.today()
    usage = db.query(UserAIUsage).filter(
        UserAIUsage.user_id == user_id,
        UserAIUsage.date == today
    ).first()

    if not usage:
        usage = UserAIUsage(user_id=user_id, date=today)
        db.add(usage)
        db.commit()
        db.refresh(usage)

    return usage


def check_and_increment_interpretation(db: Session, user_id: UUID) -> None:
    """
    Check if user has remaining interpretation quota.
    Raises HTTP 429 if limit reached, otherwise increments counter.
    """
    usage = _get_or_create_today(db, user_id)

    if usage.interpretation_count >= INTERPRETATION_LIMIT:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail={
                "error": "daily_limit_reached",
                "feature": "interpretation",
                "limit": INTERPRETATION_LIMIT,
                "used": usage.interpretation_count,
                "resets_at": _midnight_utc_iso(),
            }
        )

    usage.interpretation_count += 1
    db.commit()


def check_and_increment_chat(db: Session, user_id: UUID) -> None:
    """
    Check if user has remaining chat quota.
    Raises HTTP 429 if limit reached, otherwise increments counter.
    """
    usage = _get_or_create_today(db, user_id)

    if usage.chat_count >= CHAT_LIMIT:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail={
                "error": "daily_limit_reached",
                "feature": "chat",
                "limit": CHAT_LIMIT,
                "used": usage.chat_count,
                "resets_at": _midnight_utc_iso(),
            }
        )

    usage.chat_count += 1
    db.commit()


def get_usage(db: Session, user_id: UUID) -> dict:
    """Return current usage stats for the user."""
    usage = _get_or_create_today(db, user_id)
    return {
        "interpretations_used": usage.interpretation_count,
        "interpretations_limit": INTERPRETATION_LIMIT,
        "chats_used": usage.chat_count,
        "chats_limit": CHAT_LIMIT,
        "resets_at": _midnight_utc_iso(),
    }


def _midnight_utc_iso() -> str:
    """Return ISO string for midnight UTC tonight."""
    from datetime import timedelta
    now = datetime.now(timezone.utc)
    midnight = (now + timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
    return midnight.isoformat()
