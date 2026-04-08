"""
Pydantic schemas for statistics responses.
"""
from typing import List, Dict, Any, Optional
from uuid import UUID
from pydantic import BaseModel
from datetime import datetime


class AnomalyPoint(BaseModel):
    """Single anomaly point."""
    depth: float
    value: float
    z_score: float


class CurveStatisticsResponse(BaseModel):
    """Response model for cached curve statistics."""
    curve_name: str
    count: int
    mean: Optional[float] = None
    std: Optional[float] = None
    min: Optional[float] = None
    max: Optional[float] = None
    median: Optional[float] = None
    q1: Optional[float] = None
    q3: Optional[float] = None
    anomaly_count: int
    anomalies: List[Dict[str, Any]] = []  # First few anomalies
    calculated_at: datetime

    class Config:
        from_attributes = True