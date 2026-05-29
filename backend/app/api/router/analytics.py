from fastapi import APIRouter, Depends, Query
from uuid import UUID
from pydantic import BaseModel
from typing import List
from app.api.dependencies import get_analytics_service, requireAdminRole
from app.db.deps import get_connection
from app.schemas.auth import UserContext
from app.schemas.analytics import (
    Granularity,
    PeriodAccuracyResponse,
    AccuracyTrendResponse,
    AccuracyByDurationResponse,
    ErrorBreakdownResponse,
    AccuracyDistributionResponse,
    SentimentPeriodAccuracyResponse,
    SentimentAccuracyTrendResponse,
    PerClassRecallResponse,
)
from app.services.analytics_service.index import AnalyticsService
import asyncpg

class ModelResponse(BaseModel):
    id: str
    name: str

router = APIRouter(prefix="/api/stats", tags=["analytics"])


# ==================== MODELS ENDPOINT ====================

@router.get(
    "/models",
    response_model=List[ModelResponse],
    summary="Get Available Models",
    description="Get list of all available ASR and sentiment models.",
)
async def get_available_models(
    user: UserContext = Depends(requireAdminRole),
    conn: asyncpg.Connection = Depends(get_connection),
):
    """
    Get all available models for analytics.
    
    Returns:
    - id: Model identifier (UUID or string)
    - name: Human-readable model name
    """
    rows = await conn.fetch("SELECT id, name FROM models ORDER BY created_at ASC")
    return [{"id": row["id"], "name": row["name"]} for row in rows]


# ==================== TRANSCRIPTION ENDPOINTS ====================

@router.get(
    "/transcription/period-accuracy",
    response_model=PeriodAccuracyResponse,
    summary="T1: Model Accuracy KPI",
    description="Overall transcription accuracy of a model within a selected period.",
)
async def get_transcription_period_accuracy(
    model_id: UUID = Query(..., description="Model ID"),
    period_start: str = Query(..., description="Period start (ISO 8601 date)"),
    period_end: str = Query(..., description="Period end (ISO 8601 date)"),
    user: UserContext = Depends(requireAdminRole),
    service: AnalyticsService = Depends(get_analytics_service),
):
    """
    Get overall transcription accuracy for a model within a period.
    
    Returns:
    - period_accuracy: Average accuracy percentage (0-100)
    - evaluation_count: Number of evaluations in the period
    """
    return await service.get_transcription_period_accuracy(model_id, period_start, period_end)


@router.get(
    "/transcription/accuracy-trend",
    response_model=AccuracyTrendResponse,
    summary="T2: Accuracy Trend Line Chart",
    description="Transcription accuracy grouped into time buckets.",
)
async def get_transcription_accuracy_trend(
    model_id: UUID = Query(..., description="Model ID"),
    period_start: str = Query(..., description="Period start (ISO 8601 date)"),
    period_end: str = Query(..., description="Period end (ISO 8601 date)"),
    granularity: Granularity = Query(..., description="Time granularity (week/month/quarter)"),
    user: UserContext = Depends(requireAdminRole),
    service: AnalyticsService = Depends(get_analytics_service),
):
    """
    Get transcription accuracy trend over time.
    
    Returns array of time buckets with accuracy and evaluation count for each bucket.
    """
    return await service.get_transcription_accuracy_trend(model_id, period_start, period_end, granularity)


@router.get(
    "/transcription/accuracy-by-duration",
    response_model=AccuracyByDurationResponse,
    summary="T3: Accuracy by Duration",
    description="Transcription accuracy grouped by audio duration buckets.",
)
async def get_transcription_accuracy_by_duration(
    model_id: UUID = Query(..., description="Model ID"),
    period_start: str = Query(..., description="Period start (ISO 8601 date)"),
    period_end: str = Query(..., description="Period end (ISO 8601 date)"),
    bucket_width_seconds: int = Query(5, ge=1, description="Duration bucket width in seconds"),
    user: UserContext = Depends(requireAdminRole),
    service: AnalyticsService = Depends(get_analytics_service),
):
    """
    Get transcription accuracy by audio duration.
    
    Shows how accuracy varies with audio length across fixed-width duration buckets.
    """
    return await service.get_transcription_accuracy_by_duration(
        model_id, period_start, period_end, bucket_width_seconds
    )


@router.get(
    "/transcription/error-breakdown",
    response_model=ErrorBreakdownResponse,
    summary="T4: Error Breakdown",
    description="Proportion of error types (substitutions, deletions, insertions).",
)
async def get_transcription_error_breakdown(
    model_id: UUID = Query(..., description="Model ID"),
    period_start: str = Query(..., description="Period start (ISO 8601 date)"),
    period_end: str = Query(..., description="Period end (ISO 8601 date)"),
    user: UserContext = Depends(requireAdminRole),
    service: AnalyticsService = Depends(get_analytics_service),
):
    """
    Get breakdown of error types for transcriptions.
    
    Returns percentages of substitutions, deletions, and insertions.
    All three ratios sum to 100%.
    """
    return await service.get_transcription_error_breakdown(model_id, period_start, period_end)


@router.get(
    "/transcription/accuracy-distribution",
    response_model=AccuracyDistributionResponse,
    summary="T5: Accuracy Distribution",
    description="Statistical distribution of transcription accuracy scores (box plot data).",
)
async def get_transcription_accuracy_distribution(
    model_id: UUID = Query(..., description="Model ID"),
    period_start: str = Query(..., description="Period start (ISO 8601 date)"),
    period_end: str = Query(..., description="Period end (ISO 8601 date)"),
    user: UserContext = Depends(requireAdminRole),
    service: AnalyticsService = Depends(get_analytics_service),
):
    """
    Get statistical distribution of transcription accuracy.
    
    Returns five-number summary (min, Q1, median, Q3, max), mean, IQR, and outliers.
    """
    return await service.get_transcription_accuracy_distribution(model_id, period_start, period_end)


# ==================== SENTIMENT ENDPOINTS ====================

@router.get(
    "/sentiment/period-accuracy",
    response_model=SentimentPeriodAccuracyResponse,
    summary="S1: Sentiment Accuracy KPI",
    description="Overall sentiment prediction accuracy with lowest performing class.",
)
async def get_sentiment_period_accuracy(
    model_id: UUID = Query(..., description="Model ID"),
    period_start: str = Query(..., description="Period start (ISO 8601 date)"),
    period_end: str = Query(..., description="Period end (ISO 8601 date)"),
    user: UserContext = Depends(requireAdminRole),
    service: AnalyticsService = Depends(get_analytics_service),
):
    """
    Get overall sentiment prediction accuracy for a model within a period.
    
    Returns:
    - period_accuracy: Overall accuracy percentage (0-100)
    - evaluation_count: Number of evaluations in the period
    - lowest_class: Sentiment class with lowest recall (for KPI callout)
    """
    return await service.get_sentiment_period_accuracy(model_id, period_start, period_end)


@router.get(
    "/sentiment/accuracy-trend",
    response_model=SentimentAccuracyTrendResponse,
    summary="S2: Sentiment Accuracy Trend",
    description="Sentiment prediction accuracy grouped into time buckets.",
)
async def get_sentiment_accuracy_trend(
    model_id: UUID = Query(..., description="Model ID"),
    period_start: str = Query(..., description="Period start (ISO 8601 date)"),
    period_end: str = Query(..., description="Period end (ISO 8601 date)"),
    granularity: Granularity = Query(..., description="Time granularity (week/month/quarter)"),
    user: UserContext = Depends(requireAdminRole),
    service: AnalyticsService = Depends(get_analytics_service),
):
    """
    Get sentiment prediction accuracy trend over time.
    
    Returns array of time buckets with accuracy and evaluation count for each bucket.
    """
    return await service.get_sentiment_accuracy_trend(model_id, period_start, period_end, granularity)


@router.get(
    "/sentiment/accuracy-by-class",
    response_model=PerClassRecallResponse,
    summary="S3: Per-Class Sentiment Recall",
    description="Recall for each sentiment class (sorted by recall ascending).",
)
async def get_sentiment_accuracy_by_class(
    model_id: UUID = Query(..., description="Model ID"),
    period_start: str = Query(..., description="Period start (ISO 8601 date)"),
    period_end: str = Query(..., description="Period end (ISO 8601 date)"),
    threshold: float = Query(70.0, ge=0, le=100, description="Threshold percentage for 'struggling' zone"),
    user: UserContext = Depends(requireAdminRole),
    service: AnalyticsService = Depends(get_analytics_service),
):
    """
    Get per-class sentiment prediction recall.
    
    Returns recall for each sentiment class, sorted by recall ascending (worst first).
    Classes below threshold are flagged for coloring in the UI.
    """
    return await service.get_sentiment_accuracy_by_class(model_id, period_start, period_end, threshold)
