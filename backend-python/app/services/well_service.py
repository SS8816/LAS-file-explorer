"""
Well service for database operations.

Handles CRUD operations for wells, curves, and data points.
"""
import logging
from typing import List, Optional, Dict, Any
from uuid import UUID
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.well import Well, WellCurve, WellData
from app.schemas.well import WellCreate, WellDataPoint

logger = logging.getLogger(__name__)


class WellService:
    """Service for well-related database operations."""

    @staticmethod
    def create_well(db: Session, well_data: WellCreate, user_id: UUID) -> Well:
        """
        Create a new well record linked to a user.

        Args:
            db: Database session
            well_data: Well creation data
            user_id: Owning user's UUID

        Returns:
            Created Well object
        """
        well = Well(**well_data.model_dump(), user_id=user_id)
        db.add(well)
        db.commit()
        db.refresh(well)
        logger.info(f"Created well: {well.id} - {well.name} for user {user_id}")
        return well

    @staticmethod
    def create_curves(
        db: Session,
        well_id: UUID,
        curves: List[Dict[str, str]]
    ) -> List[WellCurve]:
        """
        Create curve records for a well.

        Args:
            db: Database session
            well_id: Well UUID
            curves: List of curve dictionaries

        Returns:
            List of created WellCurve objects
        """
        curve_objects = []
        for curve_data in curves:
            curve = WellCurve(
                well_id=well_id,
                name=curve_data["name"],
                unit=curve_data.get("unit", ""),
                description=curve_data.get("description", ""),
                api_code=curve_data.get("api_code", "")
            )
            curve_objects.append(curve)

        db.add_all(curve_objects)
        db.commit()
        logger.info(f"Created {len(curve_objects)} curves for well {well_id}")
        return curve_objects

    @staticmethod
    def create_well_data(
        db: Session,
        well_id: UUID,
        data_points: List[Dict[str, Any]],
        batch_size: int = 500
    ) -> int:
        """
        Create well data records in batches for performance.

        Args:
            db: Database session
            well_id: Well UUID
            data_points: List of {depth: float, values: dict}
            batch_size: Number of records per batch

        Returns:
            Number of records created
        """
        total_created = 0

        for i in range(0, len(data_points), batch_size):
            batch = data_points[i:i + batch_size]
            data_objects = []

            for point in batch:
                data_obj = WellData(
                    well_id=well_id,
                    depth=point["depth"],
                    data=point["values"]
                )
                data_objects.append(data_obj)

            db.add_all(data_objects)
            db.commit()
            total_created += len(data_objects)

            if (i + batch_size) % 5000 == 0:  # Log every 5000 records
                logger.info(f"Inserted {total_created} data points for well {well_id}")

        logger.info(f"Completed: {total_created} data points for well {well_id}")
        return total_created

    @staticmethod
    def get_wells_by_user(db: Session, user_id: UUID) -> List[Well]:
        """
        Get all wells for a specific user, with curve and data counts.
        """
        # Subquery: curve counts per well
        curve_counts = (
            db.query(WellCurve.well_id, func.count(WellCurve.id).label("curve_count"))
            .group_by(WellCurve.well_id)
            .subquery()
        )

        # Subquery: data point counts per well
        data_counts = (
            db.query(WellData.well_id, func.count(WellData.id).label("data_point_count"))
            .group_by(WellData.well_id)
            .subquery()
        )

        rows = (
            db.query(Well, curve_counts.c.curve_count, data_counts.c.data_point_count)
            .filter(Well.user_id == user_id)
            .outerjoin(curve_counts, Well.id == curve_counts.c.well_id)
            .outerjoin(data_counts, Well.id == data_counts.c.well_id)
            .order_by(Well.uploaded_at.desc())
            .all()
        )

        wells = []
        for well, curve_count, data_point_count in rows:
            well.curve_count = curve_count or 0
            well.data_point_count = data_point_count or 0
            wells.append(well)

        return wells


    @staticmethod
    def get_well_by_id(db: Session, well_id: UUID) -> Optional[Well]:
        """
        Get well by ID.

        Args:
            db: Database session
            well_id: Well UUID

        Returns:
            Well object or None
        """
        return db.query(Well).filter(Well.id == well_id).first()

    @staticmethod
    def get_well_curves(db: Session, well_id: UUID) -> List[WellCurve]:
        """
        Get all curves for a well.

        Args:
            db: Database session
            well_id: Well UUID

        Returns:
            List of WellCurve objects
        """
        return db.query(WellCurve).filter(
            WellCurve.well_id == well_id
        ).order_by(WellCurve.name).all()

    @staticmethod
    def get_well_data(
        db: Session,
        well_id: UUID,
        curves: Optional[List[str]] = None,
        start_depth: Optional[float] = None,
        end_depth: Optional[float] = None
    ) -> List[Dict[str, Any]]:
        """
        Get well data with optional filtering.

        Args:
            db: Database session
            well_id: Well UUID
            curves: Optional list of curve names to include
            start_depth: Optional minimum depth
            end_depth: Optional maximum depth

        Returns:
            List of {depth: float, values: dict}
        """
        query = db.query(WellData).filter(WellData.well_id == well_id)

        # Apply depth filters
        if start_depth is not None:
            query = query.filter(WellData.depth >= start_depth)
        if end_depth is not None:
            query = query.filter(WellData.depth <= end_depth)

        query = query.order_by(WellData.depth)

        results = query.all()

        # Format results
        data = []
        for row in results:
            values = row.data

            # Filter curves if specified
            if curves:
                values = {k: v for k, v in values.items() if k in curves}

            data.append({
                "depth": float(row.depth),
                "values": values
            })

        return data

    @staticmethod
    def delete_well(db: Session, well_id: UUID) -> bool:
        """
        Delete a well and all associated data.

        Args:
            db: Database session
            well_id: Well UUID

        Returns:
            True if deleted, False if not found
        """
        well = db.query(Well).filter(Well.id == well_id).first()
        if not well:
            return False

        db.delete(well)  # Cascade will delete curves and data
        db.commit()
        logger.info(f"Deleted well: {well_id}")
        return True

    @staticmethod
    def get_data_count(db: Session, well_id: UUID) -> int:
        """Get count of data points for a well."""
        return db.query(func.count(WellData.id)).filter(
            WellData.well_id == well_id
        ).scalar()

    @staticmethod
    def get_depth_range(db: Session, well_id: UUID) -> Optional[Dict[str, float]]:
        """Get actual depth range from data."""
        result = db.query(
            func.min(WellData.depth),
            func.max(WellData.depth)
        ).filter(WellData.well_id == well_id).first()

        if result and result[0] is not None:
            return {"min": float(result[0]), "max": float(result[1])}
        return None

    @staticmethod
    def create_curve_statistics(
        db: Session,
        well_id: UUID,
        curve_name: str,
        statistics: Dict[str, float],
        anomalies: List[Dict[str, Any]]
    ):
        """
        Store pre-calculated statistics for a curve.

        Args:
            db: Database session
            well_id: Well ID
            curve_name: Name of the curve
            statistics: Dict with count, mean, std, min, max, median, q1, q3
            anomalies: List of anomaly dicts

        Returns:
            CurveStatistics object
        """
        from app.models.well import CurveStatistics

        curve_stat = CurveStatistics(
            well_id=well_id,
            curve_name=curve_name,
            count=statistics['count'],
            mean=statistics.get('mean'),
            std=statistics.get('std'),
            min=statistics.get('min'),
            max=statistics.get('max'),
            median=statistics.get('median'),
            q1=statistics.get('q1'),
            q3=statistics.get('q3'),
            anomaly_count=len(anomalies),
            anomalies=anomalies  # Store as JSONB
        )

        db.add(curve_stat)
        db.commit()
        db.refresh(curve_stat)

        return curve_stat

    @staticmethod
    def get_curve_statistics(
        db: Session,
        well_id: UUID,
        curve_names: Optional[List[str]] = None
    ):
        """
        Retrieve cached statistics for curves.

        Args:
            db: Database session
            well_id: Well ID
            curve_names: Optional list of curve names to filter

        Returns:
            List of CurveStatistics objects
        """
        from app.models.well import CurveStatistics

        query = db.query(CurveStatistics).filter(
            CurveStatistics.well_id == well_id
        )

        if curve_names:
            query = query.filter(CurveStatistics.curve_name.in_(curve_names))

        return query.all()

    @staticmethod
    def delete_curve_statistics(db: Session, well_id: UUID):
        """Delete all statistics for a well (used when re-calculating)."""
        from app.models.well import CurveStatistics

        db.query(CurveStatistics).filter(
            CurveStatistics.well_id == well_id
        ).delete()
        db.commit()


# Global instance
well_service = WellService()