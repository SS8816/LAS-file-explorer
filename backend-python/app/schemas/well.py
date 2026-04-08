"""
Pydantic schemas for API request/response validation.
"""
from datetime import datetime
from typing import Optional, Dict, Any, List
from uuid import UUID
from pydantic import BaseModel, Field


# Well Schemas
class WellBase(BaseModel):
    """Base well schema with common fields."""
    name: str
    company: Optional[str] = None
    field: Optional[str] = None
    location: Optional[str] = None
    country: Optional[str] = None


class WellCreate(WellBase):
    """Schema for creating a new well."""
    start_depth: float
    stop_depth: float
    step: float
    null_value: float
    las_version: str
    s3_key: str
    s3_url: str
    well_metadata: Optional[Dict[str, Any]] = None


class WellResponse(WellBase):
    """Schema for well responses."""
    id: UUID
    start_depth: float
    stop_depth: float
    step: float
    null_value: float
    las_version: str
    uploaded_at: datetime
    curve_count: Optional[int] = None
    data_point_count: Optional[int] = None

    class Config:
        from_attributes = True


# Well Curve Schemas
class WellCurveResponse(BaseModel):
    """Schema for well curve responses."""
    id: UUID
    well_id: UUID
    name: str
    unit: Optional[str] = None
    description: Optional[str] = None
    api_code: Optional[str] = None

    class Config:
        from_attributes = True


# Well Data Schemas
class WellDataPoint(BaseModel):
    """Single data point with depth and curve values."""
    depth: float
    values: Dict[str, float]


class WellDataResponse(BaseModel):
    """Response for well data queries."""
    well_id: UUID = Field(..., serialization_alias="wellId")
    data_points: int = Field(..., serialization_alias="dataPoints")
    data: List[WellDataPoint]

    class Config:
        populate_by_name = True


# Statistics Schemas
class CurveStatistics(BaseModel):
    """Statistics for a single curve."""
    curve: str
    count: int
    mean: float
    std: float
    min: float
    max: float
    median: float
    q1: float  # 25th percentile
    q3: float  # 75th percentile

    class Config:
        populate_by_name = True


class WellStatisticsResponse(BaseModel):
    """Response for statistics calculations."""
    well_id: UUID
    curves: List[str]
    depth_range: Dict[str, float]
    statistics: List[CurveStatistics]


# Anomaly Detection Schemas
class AnomalyPoint(BaseModel):
    """Single anomaly point."""
    depth: float
    value: float
    z_score: Optional[float] = None
    expected_range: Optional[Dict[str, float]] = None


class AnomalyResponse(BaseModel):
    """Response for anomaly detection."""
    well_id: UUID
    curve: str
    method: str
    threshold: float
    anomaly_count: int
    anomalies: List[AnomalyPoint]


# AI Interpretation Schemas
class InterpretationRequest(BaseModel):
    """Request for AI interpretation."""
    curves: List[str] = Field(..., min_length=1)
    start_depth: Optional[float] = None
    end_depth: Optional[float] = None
    include_statistics: bool = True
    detect_anomalies: bool = True
    anomaly_threshold: float = 3.0


class InterpretationResponse(BaseModel):
    """Response from AI interpretation."""
    well_id: UUID
    curves: List[str]
    depth_range: Dict[str, float]
    interpretation: str
    statistics: Optional[List[CurveStatistics]] = None
    anomalies: Optional[Dict[str, AnomalyResponse]] = None
    ai_provider: str


# Chat Schemas
class ChatMessage(BaseModel):
    """Single chat message."""
    role: str = Field(..., pattern="^(user|assistant)$")
    content: str


class ChatRequest(BaseModel):
    """Request for chatbot."""
    message: str = Field(..., min_length=1)
    conversation_history: Optional[List[ChatMessage]] = None


class ChatResponse(BaseModel):
    """Response from chatbot."""
    well_id: UUID
    response: str
    ai_provider: str