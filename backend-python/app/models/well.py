"""
SQLAlchemy models for well-log data.
"""
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, DateTime, JSON, ForeignKey, Index, Text, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
import uuid

from app.database import Base


class Well(Base):
    """Well metadata and information."""

    __tablename__ = "wells"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)

    # Owner (authenticated user)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    name = Column(String(255), nullable=False, index=True)
    company = Column(String(255))
    field = Column(String(255))
    location = Column(String(255))
    country = Column(String(100))

    # Depth information
    start_depth = Column(Float, nullable=False)
    stop_depth = Column(Float, nullable=False)
    step = Column(Float, nullable=False)
    null_value = Column(Float, nullable=False)

    # LAS file info
    las_version = Column(String(10))

    # S3 storage
    s3_key = Column(String(500), nullable=False)
    s3_url = Column(Text, nullable=False)

    # Well metadata (flexible JSONB storage)
    well_metadata = Column(JSON, nullable=True)

    # Timestamps
    uploaded_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # Relationships
    owner = relationship("User", back_populates="wells")
    curves = relationship("WellCurve", back_populates="well", cascade="all, delete-orphan")
    data = relationship("WellData", back_populates="well", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Well(id={self.id}, name={self.name})>"


class WellCurve(Base):
    """Well curve (log) metadata."""

    __tablename__ = "well_curves"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    well_id = Column(UUID(as_uuid=True), ForeignKey("wells.id", ondelete="CASCADE"), nullable=False)

    name = Column(String(100), nullable=False)
    unit = Column(String(50))
    description = Column(Text)
    api_code = Column(String(100))

    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    # Relationships
    well = relationship("Well", back_populates="curves")

    # Indexes
    __table_args__ = (
        Index("idx_well_curves_well_id", "well_id"),
        Index("idx_well_curves_unique", "well_id", "name", unique=True),
    )

    def __repr__(self):
        return f"<WellCurve(name={self.name}, unit={self.unit})>"


class WellData(Base):
    """Well-log data points (depth-indexed time series)."""

    __tablename__ = "well_data"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    well_id = Column(UUID(as_uuid=True), ForeignKey("wells.id", ondelete="CASCADE"), nullable=False)

    depth = Column(Float, nullable=False)
    data = Column(JSON, nullable=False)  # All curve values at this depth

    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    # Relationships
    well = relationship("Well", back_populates="data")

    # Indexes for performance
    __table_args__ = (
        Index("idx_well_data_well_id", "well_id"),
        Index("idx_well_data_depth", "well_id", "depth"),
    )

    def __repr__(self):
        return f"<WellData(well_id={self.well_id}, depth={self.depth})>"


class CurveStatistics(Base):
    """Pre-calculated statistics for well curves."""

    __tablename__ = "curve_statistics"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    well_id = Column(UUID(as_uuid=True), ForeignKey("wells.id", ondelete="CASCADE"), nullable=False)
    curve_name = Column(String(100), nullable=False)

    # Basic statistics
    count = Column(Integer, nullable=False)
    mean = Column(Float)
    std = Column(Float)
    min = Column(Float)
    max = Column(Float)
    median = Column(Float)
    q1 = Column(Float)
    q3 = Column(Float)

    # Anomaly information
    anomaly_count = Column(Integer, default=0)
    anomalies = Column(JSON)  # List of {depth, value, z_score}

    # Metadata
    calculated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    # Indexes
    __table_args__ = (
        Index('idx_curve_stats_well_id', 'well_id'),
        Index('idx_curve_stats_curve_name', 'curve_name'),
        Index('idx_curve_stats_well_curve', 'well_id', 'curve_name', unique=True),
    )

    def __repr__(self):
        return f"<CurveStatistics(curve={self.curve_name}, mean={self.mean}, anomalies={self.anomaly_count})>"