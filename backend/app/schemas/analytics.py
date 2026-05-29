from datetime import datetime
from typing import Optional, List
from uuid import UUID
from pydantic import BaseModel, Field
from enum import Enum


class Granularity(str, Enum):
    """Time granularity for trend data"""
    WEEK = "week"
    MONTH = "month"
    QUARTER = "quarter"


# ==================== TRANSCRIPTION SCHEMAS ====================

class PeriodAccuracyResponse(BaseModel):
    """T1: Model Accuracy KPI Card"""
    model_id: UUID
    period_start: str
    period_end: str
    period_accuracy: Optional[float] = Field(None, ge=0, le=100)
    evaluation_count: int


class AccuracyTrendDataPoint(BaseModel):
    """Data point for accuracy trend"""
    bucket: str
    avg_accuracy: Optional[float] = Field(None, ge=0, le=100)
    evaluation_count: int


class AccuracyTrendResponse(BaseModel):
    """T2: Accuracy Trend Line Chart"""
    model_id: UUID
    granularity: Granularity
    period_start: str
    period_end: str
    data: List[AccuracyTrendDataPoint]


class AccuracyByDurationDataPoint(BaseModel):
    """Data point for accuracy by duration"""
    bucket_start: int
    avg_accuracy: Optional[float] = Field(None, ge=0, le=100)
    evaluation_count: int


class AccuracyByDurationResponse(BaseModel):
    """T3: Accuracy by Audio Duration - Grouped Bar Chart"""
    model_id: UUID
    bucket_width_seconds: int
    data: List[AccuracyByDurationDataPoint]


class ErrorBreakdownResponse(BaseModel):
    """T4: Error Breakdown - Donut Charts"""
    model_id: UUID
    period_start: str
    period_end: str
    total_errors: int
    substitution_ratio: Optional[float] = Field(None, ge=0, le=100)
    deletion_ratio: Optional[float] = Field(None, ge=0, le=100)
    insertion_ratio: Optional[float] = Field(None, ge=0, le=100)


class AccuracyDistributionResponse(BaseModel):
    """T5: Accuracy Distribution - Box Plot"""
    model_id: UUID
    period_start: str
    period_end: str
    evaluation_count: int
    min: Optional[float] = Field(None, ge=0, le=100)
    q1: Optional[float] = Field(None, ge=0, le=100)
    median: Optional[float] = Field(None, ge=0, le=100)
    q3: Optional[float] = Field(None, ge=0, le=100)
    max: Optional[float] = Field(None, ge=0, le=100)
    mean: Optional[float] = Field(None, ge=0, le=100)
    iqr: Optional[float] = Field(None, ge=0)
    outliers: List[float] = Field(default_factory=list)


# ==================== SENTIMENT SCHEMAS ====================

class LowestClassInfo(BaseModel):
    """Lowest performing sentiment class"""
    sentiment_label: str
    recall: float = Field(ge=0, le=100)
    evaluation_count: int


class SentimentPeriodAccuracyResponse(BaseModel):
    """S1: Sentiment Accuracy KPI Card"""
    model_id: UUID
    period_start: str
    period_end: str
    period_accuracy: Optional[float] = Field(None, ge=0, le=100)
    evaluation_count: int
    lowest_class: Optional[LowestClassInfo] = None


class SentimentAccuracyTrendDataPoint(BaseModel):
    """Data point for sentiment accuracy trend"""
    bucket: str
    accuracy: Optional[float] = Field(None, ge=0, le=100)
    evaluation_count: int


class SentimentAccuracyTrendResponse(BaseModel):
    """S2: Sentiment Accuracy Trend Line Chart"""
    model_id: UUID
    granularity: Granularity
    period_start: str
    period_end: str
    data: List[SentimentAccuracyTrendDataPoint]


class PerClassRecallDataPoint(BaseModel):
    """Data point for per-class recall"""
    sentiment_label: str
    recall: float = Field(ge=0, le=100)
    correct: int
    total: int
    below_threshold: bool


class PerClassRecallResponse(BaseModel):
    """S3: Per-Class Sentiment Recall - Grouped Bar Chart"""
    model_id: UUID
    period_start: str
    period_end: str
    threshold: float = Field(ge=0, le=100)
    data: List[PerClassRecallDataPoint]
