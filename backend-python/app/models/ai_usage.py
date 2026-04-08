"""
AI usage tracking model for per-user daily rate limiting.
"""
from datetime import date, datetime, timezone
from sqlalchemy import Column, Integer, Date, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
import uuid

from app.database import Base


class UserAIUsage(Base):
    """
    Tracks daily AI API usage per user.
    One row per (user_id, date). Resets automatically because a new row
    is created each day — no cron job needed.
    """

    __tablename__ = "user_ai_usage"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    date = Column(Date, nullable=False, default=date.today)
    interpretation_count = Column(Integer, default=0, nullable=False)
    chat_count = Column(Integer, default=0, nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # Relationship
    user = relationship("User", back_populates="ai_usage")

    # Unique constraint: one row per user per day
    __table_args__ = (
        UniqueConstraint("user_id", "date", name="uq_user_ai_usage_per_day"),
    )

    def __repr__(self):
        return f"<UserAIUsage(user={self.user_id}, date={self.date}, interp={self.interpretation_count}, chat={self.chat_count})>"
