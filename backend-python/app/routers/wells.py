"""
API routes for well-log operations.
All endpoints require authentication. Users can only access their own wells.
"""
import logging
import numpy as np
from typing import List, Optional
from uuid import UUID
from fastapi import APIRouter, Depends, File, UploadFile, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.well import (
    WellResponse,
    WellCurveResponse,
    WellDataResponse,
    WellStatisticsResponse,
    AnomalyResponse,
    InterpretationRequest,
    InterpretationResponse,
    ChatRequest,
    ChatResponse,
    CurveStatistics,
    AnomalyPoint,
    WellDataPoint
)
from app.services.las_parser import LASParser, LASParseError
from app.services.s3_service import s3_service, S3ServiceError
from app.services.well_service import well_service
from app.services.statistics_service import statistics_service
from app.services.ai_service import get_ai_service, AIServiceError
from app.services.auth_service import get_current_user
from app.services.rate_limit_service import check_and_increment_interpretation, check_and_increment_chat
from app.schemas.well import WellCreate
from app.config import settings

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/wells", tags=["wells"])


def _verify_well_ownership(well, current_user: User):
    """Raise 403 if well doesn't belong to current user."""
    if well.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this well"
        )


@router.post("/upload", response_model=dict, status_code=201)
async def upload_well(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Upload and process a LAS file.
    Steps:
    1. Validate file type
    2. Parse LAS file
    3. Upload to S3
    4. Store in database (linked to current user)
    """
    if not file.filename.lower().endswith('.las'):
        raise HTTPException(status_code=400, detail="Only .las files are allowed")

    try:
        content = await file.read()
        file_content = content.decode('utf-8')
        logger.info(f"Processing LAS file: {file.filename} for user {current_user.email}")

        parsed = LASParser.parse(file_content)

        s3_key, s3_url = s3_service.upload_file(content, file.filename, "text/plain")

        well_data = WellCreate(
            name=parsed.well_name,
            company=parsed.company,
            field=parsed.field,
            location=parsed.location,
            country=parsed.country,
            start_depth=parsed.start_depth,
            stop_depth=parsed.stop_depth,
            step=parsed.step,
            null_value=parsed.null_value,
            las_version=parsed.version,
            s3_key=s3_key,
            s3_url=s3_url,
            well_metadata=parsed.well_info
        )

        # Pass user_id so the well is owned by this user
        well = well_service.create_well(db, well_data, user_id=current_user.id)
        well_service.create_curves(db, well.id, parsed.curves)
        data_count = well_service.create_well_data(db, well.id, parsed.data)

        logger.info(f"Pre-calculating statistics for {len(parsed.curves)} curves...")
        curve_names = [c['name'] for c in parsed.curves]
        data = well_service.get_well_data(db, well.id)
        stats = statistics_service.calculate_statistics(data, curve_names)

        for curve_name in curve_names:
            if curve_name in stats:
                anomalies = statistics_service.detect_anomalies(
                    data, curve_name, method="zscore", threshold=3.0
                )
                well_service.create_curve_statistics(
                    db, well.id, curve_name, stats[curve_name], anomalies
                )

        logger.info(f"Well upload complete: {well.id}")

        return {
            "message": "Well uploaded and processed successfully",
            "well": {
                "id": str(well.id),
                "name": well.name,
                "company": well.company,
                "field": well.field,
                "location": well.location,
                "country": well.country,
                "depth_range": {
                    "start": well.start_depth,
                    "stop": well.stop_depth,
                    "step": well.step
                },
                "curve_count": len(parsed.curves),
                "data_point_count": data_count
            }
        }

    except LASParseError as e:
        logger.error(f"LAS parsing error: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    except S3ServiceError as e:
        logger.error(f"S3 error: {e}")
        raise HTTPException(status_code=500, detail="Failed to upload file to S3")
    except Exception as e:
        logger.error(f"Unexpected error during upload: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to process file")


@router.get("/", response_model=dict)
def get_all_wells(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get list of wells belonging to the current user."""
    wells = well_service.get_wells_by_user(db, current_user.id)
    return {"wells": [WellResponse.model_validate(w) for w in wells]}


@router.get("/{well_id}", response_model=dict)
def get_well_by_id(
    well_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get well details by ID."""
    well = well_service.get_well_by_id(db, well_id)
    if not well:
        raise HTTPException(status_code=404, detail="Well not found")
    _verify_well_ownership(well, current_user)

    curves = well_service.get_well_curves(db, well_id)
    return {
        "well": WellResponse.model_validate(well),
        "curves": [WellCurveResponse.model_validate(c) for c in curves]
    }


@router.get("/{well_id}/data", response_model=WellDataResponse)
def get_well_data(
    well_id: UUID,
    curves: Optional[str] = Query(None, description="Comma-separated curve names"),
    start_depth: Optional[float] = Query(None, description="Minimum depth"),
    end_depth: Optional[float] = Query(None, description="Maximum depth"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get well-log data with optional filtering."""
    well = well_service.get_well_by_id(db, well_id)
    if not well:
        raise HTTPException(status_code=404, detail="Well not found")
    _verify_well_ownership(well, current_user)

    curve_list = curves.split(',') if curves else None
    data = well_service.get_well_data(db, well_id, curve_list, start_depth, end_depth)

    return WellDataResponse(
        well_id=well_id,
        data_points=len(data),
        data=[WellDataPoint(**point) for point in data]
    )


@router.get("/{well_id}/statistics", response_model=WellStatisticsResponse)
def get_statistics(
    well_id: UUID,
    curves: str = Query(..., description="Comma-separated curve names"),
    start_depth: Optional[float] = None,
    end_depth: Optional[float] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Calculate statistics for specified curves."""
    well = well_service.get_well_by_id(db, well_id)
    if not well:
        raise HTTPException(status_code=404, detail="Well not found")
    _verify_well_ownership(well, current_user)

    curve_list = curves.split(',')
    data = well_service.get_well_data(db, well_id, curve_list, start_depth, end_depth)
    if not data:
        raise HTTPException(status_code=404, detail="No data found")

    stats = statistics_service.calculate_statistics(data, curve_list)
    curve_stats = []
    for curve, stat_dict in stats.items():
        curve_stats.append(CurveStatistics(**stat_dict, curve=curve))

    return WellStatisticsResponse(
        well_id=well_id,
        curves=curve_list,
        depth_range={
            "start": start_depth or well.start_depth,
            "end": end_depth or well.stop_depth
        },
        statistics=curve_stats
    )


@router.get("/{well_id}/anomalies", response_model=AnomalyResponse)
def detect_anomalies(
    well_id: UUID,
    curve: str = Query(..., description="Curve name"),
    method: str = Query("zscore", description="Detection method (zscore or iqr)"),
    threshold: float = Query(3.0, description="Threshold for detection"),
    start_depth: Optional[float] = None,
    end_depth: Optional[float] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Detect anomalies in a curve using statistical methods."""
    well = well_service.get_well_by_id(db, well_id)
    if not well:
        raise HTTPException(status_code=404, detail="Well not found")
    _verify_well_ownership(well, current_user)

    data = well_service.get_well_data(db, well_id, [curve], start_depth, end_depth)
    if not data:
        raise HTTPException(status_code=404, detail="No data found")

    try:
        anomalies = statistics_service.detect_anomalies(data, curve, method, threshold)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    return AnomalyResponse(
        well_id=well_id,
        curve=curve,
        method=method,
        threshold=threshold,
        anomaly_count=len(anomalies),
        anomalies=[AnomalyPoint(**a) for a in anomalies]
    )


@router.post("/{well_id}/interpret", response_model=InterpretationResponse)
def interpret_well_data(
    well_id: UUID,
    request: InterpretationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Generate AI interpretation of well-log data.
    Rate limited: 5 per user per day.
    """
    well = well_service.get_well_by_id(db, well_id)
    if not well:
        raise HTTPException(status_code=404, detail="Well not found")
    _verify_well_ownership(well, current_user)

    # Rate limit check — raises 429 if exceeded
    check_and_increment_interpretation(db, current_user.id)

    data = well_service.get_well_data(
        db, well_id,
        request.curves,
        request.start_depth,
        request.end_depth
    )
    if not data:
        raise HTTPException(status_code=404, detail="No data found")

    depth_range = {
        "start": request.start_depth or well.start_depth,
        "end": request.end_depth or well.stop_depth
    }

    statistics = None
    curve_stats = None
    anomalies_dict = None
    anomaly_responses = None

    if request.include_statistics or request.detect_anomalies:
        cached_stats = well_service.get_curve_statistics(db, well_id, request.curves)

        if request.include_statistics:
            stats = {}
            curve_stats = []
            for cs in cached_stats:
                stat_dict = {
                    'count': cs.count,
                    'mean': cs.mean,
                    'std': cs.std,
                    'min': cs.min,
                    'max': cs.max,
                    'median': cs.median,
                    'q1': cs.q1,
                    'q3': cs.q3
                }
                stats[cs.curve_name] = stat_dict
                curve_stats.append(CurveStatistics(**stat_dict, curve=cs.curve_name))
            statistics = stats

        if request.detect_anomalies:
            anomalies_dict = {}
            anomaly_responses = {}
            for cs in cached_stats:
                anomalies_dict[cs.curve_name] = cs.anomalies or []
                anomaly_responses[cs.curve_name] = AnomalyResponse(
                    well_id=well_id,
                    curve=cs.curve_name,
                    method="zscore",
                    threshold=request.anomaly_threshold,
                    anomaly_count=cs.anomaly_count,
                    anomalies=[AnomalyPoint(**a) for a in (cs.anomalies or [])[:100]]
                )

    try:
        metadata_value = getattr(well, 'well_metadata', None)
        if metadata_value and not isinstance(metadata_value, dict):
            metadata_value = None

        interpretation = get_ai_service().interpret_well_data(
            curves=request.curves,
            depth_range=depth_range,
            data_sample=data,
            statistics=statistics,
            anomalies=anomalies_dict,
            well_metadata=metadata_value
        )
    except AIServiceError as e:
        logger.error(f"AI interpretation error: {e}")
        raise HTTPException(status_code=500, detail="AI interpretation failed")

    return InterpretationResponse(
        well_id=well_id,
        curves=request.curves,
        depth_range=depth_range,
        interpretation=interpretation,
        statistics=curve_stats,
        anomalies=anomaly_responses,
        ai_provider=settings.ai_provider.value
    )


@router.post("/{well_id}/chat", response_model=ChatResponse)
def chat_with_well_data(
    well_id: UUID,
    request: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Chat with AI about well data.
    Rate limited: 10 messages per user per day.
    """
    well = well_service.get_well_by_id(db, well_id)
    if not well:
        raise HTTPException(status_code=404, detail="Well not found")
    _verify_well_ownership(well, current_user)

    # Rate limit check — raises 429 if exceeded
    check_and_increment_chat(db, current_user.id)

    curves = [c.name for c in well_service.get_well_curves(db, well_id)]
    data_count = well_service.get_data_count(db, well_id)
    sample_data = well_service.get_well_data(db, well_id, curves[:5], None, None)[:20]
    cached_stats = well_service.get_curve_statistics(db, well_id, curves)

    summary = {
        'well_name': well.name,
        'company': well.company,
        'total_points': data_count,
        'depth_range': {
            'start': well.start_depth,
            'end': well.stop_depth
        },
        'statistics': {},
        'sample_data': sample_data[:10]
    }

    for cs in cached_stats:
        summary['statistics'][cs.curve_name] = {
            'count': cs.count,
            'mean': cs.mean,
            'std': cs.std,
            'min': cs.min,
            'max': cs.max,
            'median': cs.median,
            'anomaly_count': cs.anomaly_count
        }

    metadata_value = getattr(well, 'well_metadata', None)
    if metadata_value and not isinstance(metadata_value, dict):
        metadata_value = None

    try:
        response = get_ai_service().chat_with_data(
            message=request.message,
            well_data_summary=summary,
            well_metadata=metadata_value,
            conversation_history=[m.model_dump() for m in request.conversation_history]
            if request.conversation_history else None
        )
    except AIServiceError as e:
        logger.error(f"AI chat error: {e}")
        raise HTTPException(status_code=500, detail="Chat failed")

    return ChatResponse(
        well_id=well_id,
        response=response,
        ai_provider=settings.ai_provider.value
    )


@router.delete("/{well_id}", status_code=200)
def delete_well(
    well_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Delete a well and ALL associated data — DB records + S3 file.
    This action is permanent and cannot be undone.
    """
    well = well_service.get_well_by_id(db, well_id)
    if not well:
        raise HTTPException(status_code=404, detail="Well not found")
    _verify_well_ownership(well, current_user)

    # Delete from S3 first (before DB — if S3 fails we want to keep the DB record)
    s3_key = well.s3_key
    try:
        s3_service.delete_file(s3_key)
        logger.info(f"Deleted S3 file: {s3_key}")
    except S3ServiceError as e:
        logger.error(f"S3 deletion failed for key {s3_key}: {e}")
        # Log but don't block — still delete from DB so user can clean up
        # (S3 key is stored, can be cleaned up manually if needed)

    # Delete from DB (cascades to curves, data, statistics)
    success = well_service.delete_well(db, well_id)
    if not success:
        raise HTTPException(status_code=404, detail="Well not found")

    return {"message": "Well and all associated data permanently deleted"}


@router.get("/{well_id}/curves/statistics", response_model=List[dict])
def get_curves_statistics(
    well_id: UUID,
    curves: Optional[str] = Query(None, description="Comma-separated curve names"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get cached statistics for curves (for curve info cards).
    Fast endpoint — uses pre-calculated stats.
    """
    well = well_service.get_well_by_id(db, well_id)
    if not well:
        raise HTTPException(status_code=404, detail="Well not found")
    _verify_well_ownership(well, current_user)

    curve_list = curves.split(',') if curves else None
    cached_stats = well_service.get_curve_statistics(db, well_id, curve_list)

    return [
        {
            'curve_name': cs.curve_name,
            'count': cs.count,
            'mean': cs.mean,
            'std': cs.std,
            'min': cs.min,
            'max': cs.max,
            'median': cs.median,
            'q1': cs.q1,
            'q3': cs.q3,
            'anomaly_count': cs.anomaly_count,
            'anomalies': cs.anomalies[:10] if cs.anomalies else [],
            'calculated_at': cs.calculated_at.isoformat()
        }
        for cs in cached_stats
    ]

@router.get("/{well_id}/curves/{curve_name}/histogram")
def get_curve_histogram(
    well_id: UUID,
    curve_name: str,
    bins: int = Query(50, description="Number of histogram bins"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Calculate and return histogram bins for a specific curve."""
    well = well_service.get_well_by_id(db, well_id)
    if not well:
        raise HTTPException(status_code=404, detail="Well not found")
    _verify_well_ownership(well, current_user)

    data = well_service.get_well_data(db, well_id, [curve_name])
    if not data:
        return {"bins": [], "counts": []}

    # Extract valid values (ignore nulls)
    values = [
        d["values"].get(curve_name) 
        for d in data 
        if d["values"].get(curve_name) is not None and d["values"].get(curve_name) > -9998.0
    ]

    if not values:
        return {"bins": [], "counts": []}

    counts, bin_edges = np.histogram(values, bins=bins)

    return {
        "counts": counts.tolist(),
        "bin_edges": bin_edges.tolist()
    }