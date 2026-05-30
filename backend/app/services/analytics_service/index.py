from datetime import datetime, date
from typing import Optional, List
import asyncpg
import logging
from math import floor

from app.schemas.analytics import (
    PeriodAccuracyResponse,
    AccuracyTrendResponse,
    AccuracyTrendDataPoint,
    AccuracyByDurationResponse,
    AccuracyByDurationDataPoint,
    ErrorBreakdownResponse,
    AccuracyDistributionResponse,
    SentimentPeriodAccuracyResponse,
    SentimentAccuracyTrendResponse,
    SentimentAccuracyTrendDataPoint,
    PerClassRecallResponse,
    PerClassRecallDataPoint,
    LowestClassInfo,
    Granularity,
)
from app.utils.errors import BadRequestError

logger = logging.getLogger(__name__)


class AnalyticsService:
    """Service for dashboard analytics endpoints."""

    def __init__(self, conn: asyncpg.Connection):
        self.conn = conn

    async def get_transcription_period_accuracy(
        self,
        model_id: str,
        period_start: str,
        period_end: str,
    ) -> PeriodAccuracyResponse:
        """T1: Period Accuracy for transcription evaluations."""
        start_date = datetime.strptime(period_start, '%Y-%m-%d').date()
        end_date = datetime.strptime(period_end, '%Y-%m-%d').date()
        query = """
        SELECT
          COUNT(*)                                                        AS evaluation_count,
          ROUND(
            (AVG(
              GREATEST(0,
                1.0 - (te.substitution_count + te.deletion_count + te.insertion_count)::FLOAT
                      / NULLIF(te.reference_word_count, 0)
              )
            ) * 100)::NUMERIC,
          2)                                                              AS period_accuracy
        FROM transcription_evaluations te
        JOIN transcriptions t ON t.id = te.transcription_id
        WHERE t.model_id       = $1
          AND te.evaluated_at >= $2
          AND te.evaluated_at <= $3
        """
        
        row = await self.conn.fetchrow(query, model_id, start_date, end_date)
        
        return PeriodAccuracyResponse(
            model_id=model_id,
            period_start=period_start,
            period_end=period_end,
            period_accuracy=row["period_accuracy"],
            evaluation_count=row["evaluation_count"] or 0,
        )

    async def get_transcription_accuracy_trend(
        self,
        model_id: str,
        period_start: str,
        period_end: str,
        granularity: Granularity,
    ) -> AccuracyTrendResponse:
        """T2: Accuracy Trend grouped by time granularity."""
        # Validate granularity to prevent SQL injection
        if granularity not in [Granularity.WEEK, Granularity.MONTH, Granularity.QUARTER]:
            raise BadRequestError(f"Invalid granularity: {granularity}")
        
        start_date = datetime.strptime(period_start, '%Y-%m-%d').date()
        end_date = datetime.strptime(period_end, '%Y-%m-%d').date()
        query = f"""
        SELECT
          DATE_TRUNC('{granularity.value}', te.evaluated_at)             AS bucket,
          COUNT(*)                                                        AS evaluation_count,
          ROUND(
            (AVG(
              GREATEST(0,
                1.0 - (te.substitution_count + te.deletion_count + te.insertion_count)::FLOAT
                      / NULLIF(te.reference_word_count, 0)
              )
            ) * 100)::NUMERIC,
          2)                                                              AS avg_accuracy
        FROM transcription_evaluations te
        JOIN transcriptions t ON t.id = te.transcription_id
        WHERE t.model_id       = $1
          AND te.evaluated_at >= $2
          AND te.evaluated_at <= $3
        GROUP BY DATE_TRUNC('{granularity.value}', te.evaluated_at)
        ORDER BY bucket ASC
        """
        
        rows = await self.conn.fetch(query, model_id, start_date, end_date)
        
        data = [
            AccuracyTrendDataPoint(
                bucket=row["bucket"].isoformat() if row["bucket"] else None,
                avg_accuracy=row["avg_accuracy"],
                evaluation_count=row["evaluation_count"] or 0,
            )
            for row in rows
        ]
        
        return AccuracyTrendResponse(
            model_id=model_id,
            granularity=granularity,
            period_start=period_start,
            period_end=period_end,
            data=data,
        )

    async def get_transcription_accuracy_by_duration(
        self,
        model_id: str,
        period_start: str,
        period_end: str,
        bucket_width_seconds: int = 5,
    ) -> AccuracyByDurationResponse:
        """T3: Accuracy by Audio Duration grouped into fixed-width buckets."""
        start_date = datetime.strptime(period_start, '%Y-%m-%d').date()
        end_date = datetime.strptime(period_end, '%Y-%m-%d').date()
        query = """
        SELECT
          FLOOR(af.duration_seconds / $4::INT) * $4::INT                 AS bucket_start,
          COUNT(*)                                                        AS evaluation_count,
          ROUND(
            (AVG(
              GREATEST(0,
                1.0 - (te.substitution_count + te.deletion_count + te.insertion_count)::FLOAT
                      / NULLIF(te.reference_word_count, 0)
              )
            ) * 100)::NUMERIC,
          2)                                                              AS avg_accuracy
        FROM transcription_evaluations te
        JOIN transcriptions t  ON t.id  = te.transcription_id
        JOIN audio_files af    ON af.id = t.audio_file_id
        WHERE t.model_id       = $1
          AND te.evaluated_at >= $2
          AND te.evaluated_at <= $3
        GROUP BY FLOOR(af.duration_seconds / $4::INT) * $4::INT
        ORDER BY bucket_start ASC
        """
        
        rows = await self.conn.fetch(query, model_id, start_date, end_date, bucket_width_seconds)
        
        data = [
            AccuracyByDurationDataPoint(
                bucket_start=int(row["bucket_start"]),
                avg_accuracy=row["avg_accuracy"],
                evaluation_count=row["evaluation_count"] or 0,
            )
            for row in rows
        ]
        
        return AccuracyByDurationResponse(
            model_id=model_id,
            bucket_width_seconds=bucket_width_seconds,
            data=data,
        )

    async def get_transcription_error_breakdown(
        self,
        model_id: str,
        period_start: str,
        period_end: str,
    ) -> ErrorBreakdownResponse:
        """T4: Error Breakdown - proportion of substitutions, deletions, insertions."""
        start_date = datetime.strptime(period_start, '%Y-%m-%d').date()
        end_date = datetime.strptime(period_end, '%Y-%m-%d').date()
        query = """
        SELECT
          SUM(te.substitution_count)                                      AS total_substitutions,
          SUM(te.deletion_count)                                          AS total_deletions,
          SUM(te.insertion_count)                                         AS total_insertions,
          SUM(te.substitution_count + te.deletion_count + te.insertion_count) AS total_errors
        FROM transcription_evaluations te
        JOIN transcriptions t ON t.id = te.transcription_id
        WHERE t.model_id       = $1
          AND te.evaluated_at >= $2
          AND te.evaluated_at <= $3
        """
        
        row = await self.conn.fetchrow(query, model_id, start_date, end_date)
        
        total_substitutions = row["total_substitutions"] or 0
        total_deletions = row["total_deletions"] or 0
        total_insertions = row["total_insertions"] or 0
        total_errors = row["total_errors"] or 0
        
        # Compute ratios in application layer to guarantee they sum to exactly 100%
        if total_errors == 0:
            return ErrorBreakdownResponse(
                model_id=model_id,
                period_start=period_start,
                period_end=period_end,
                total_errors=0,
                substitution_ratio=None,
                deletion_ratio=None,
                insertion_ratio=None,
            )
        
        substitution_ratio = round((total_substitutions / total_errors) * 100, 2)
        deletion_ratio = round((total_deletions / total_errors) * 100, 2)
        insertion_ratio = round((total_insertions / total_errors) * 100, 2)
        
        return ErrorBreakdownResponse(
            model_id=model_id,
            period_start=period_start,
            period_end=period_end,
            total_errors=total_errors,
            substitution_ratio=substitution_ratio,
            deletion_ratio=deletion_ratio,
            insertion_ratio=insertion_ratio,
        )

    async def get_transcription_accuracy_distribution(
        self,
        model_id: str,
        period_start: str,
        period_end: str,
    ) -> AccuracyDistributionResponse:
        """T5: Accuracy Distribution - box plot statistics."""
        start_date = datetime.strptime(period_start, '%Y-%m-%d').date()
        end_date = datetime.strptime(period_end, '%Y-%m-%d').date()
        query = """
        WITH scores AS (
          SELECT
            GREATEST(0,
              1.0 - (te.substitution_count + te.deletion_count + te.insertion_count)::FLOAT
                    / NULLIF(te.reference_word_count, 0)
            ) * 100                                                       AS accuracy
          FROM transcription_evaluations te
          JOIN transcriptions t ON t.id = te.transcription_id
          WHERE t.model_id       = $1
            AND te.evaluated_at >= $2
            AND te.evaluated_at <= $3
        ),
        percentiles AS (
          SELECT
            COUNT(*)                                                      AS evaluation_count,
            MIN(accuracy)                                                 AS min,
            PERCENTILE_CONT(0.25) WITHIN GROUP (ORDER BY accuracy)       AS q1,
            PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY accuracy)       AS median,
            PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY accuracy)       AS q3,
            MAX(accuracy)                                                 AS max,
            AVG(accuracy)                                                 AS mean
          FROM scores
        )
        SELECT
          p.*,
          ROUND((p.q3 - p.q1)::NUMERIC, 2)                              AS iqr,
          ARRAY(
            SELECT ROUND(accuracy::NUMERIC, 2)
            FROM scores
            WHERE accuracy < p.q1 - 1.5 * (p.q3 - p.q1)
               OR accuracy > p.q3 + 1.5 * (p.q3 - p.q1)
            ORDER BY accuracy
          )                                                              AS outliers
        FROM percentiles p
        """
        
        row = await self.conn.fetchrow(query, model_id, start_date, end_date)
        
        if not row or row["evaluation_count"] == 0:
            return AccuracyDistributionResponse(
                model_id=model_id,
                period_start=period_start,
                period_end=period_end,
                evaluation_count=0,
                min=None,
                q1=None,
                median=None,
                q3=None,
                max=None,
                mean=None,
                iqr=None,
                outliers=[],
            )
        
        # Convert outliers array to list of floats
        outliers = list(row["outliers"]) if row["outliers"] else []
        
        return AccuracyDistributionResponse(
            model_id=model_id,
            period_start=period_start,
            period_end=period_end,
            evaluation_count=row["evaluation_count"] or 0,
            min=row["min"],
            q1=row["q1"],
            median=row["median"],
            q3=row["q3"],
            max=row["max"],
            mean=row["mean"],
            iqr=row["iqr"],
            outliers=outliers,
        )

    # ==================== SENTIMENT METHODS ====================

    async def get_sentiment_period_accuracy(
        self,
        model_id: str,
        period_start: str,
        period_end: str,
    ) -> SentimentPeriodAccuracyResponse:
        """S1: Period Sentiment Accuracy with lowest performing class."""
        start_date = datetime.strptime(period_start, '%Y-%m-%d').date()
        end_date = datetime.strptime(period_end, '%Y-%m-%d').date()
        query = """
        WITH overall AS (
          SELECT
            COUNT(*)                                                      AS evaluation_count,
            ROUND(
              (SUM(se.is_correct::INT)::FLOAT / NULLIF(COUNT(*), 0) * 100)::NUMERIC,
            2)                                                            AS period_accuracy
          FROM sentiment_evaluations se
          JOIN sentiment_predictions sp ON sp.id = se.prediction_id
          WHERE sp.model_id       = $1
            AND se.evaluated_at  >= $2
            AND se.evaluated_at  <= $3
        ),
        per_class AS (
          SELECT
            sl.name                                                       AS sentiment_label,
            COUNT(*)                                                      AS class_count,
            ROUND(
              (SUM(CASE WHEN se.is_correct THEN 1 ELSE 0 END)::FLOAT
              / NULLIF(COUNT(*), 0) * 100)::NUMERIC,
            2)                                                            AS recall
          FROM sentiment_evaluations se
          JOIN sentiment_predictions sp ON sp.id  = se.prediction_id
          JOIN sentiment_labels sl       ON sl.id = se.actual_sentiment_id
          WHERE sp.model_id       = $1
            AND se.evaluated_at  >= $2
            AND se.evaluated_at  <= $3
          GROUP BY sl.id, sl.name
        ),
        lowest AS (
          SELECT sentiment_label, recall, class_count AS evaluation_count
          FROM per_class
          WHERE recall IS NOT NULL
          ORDER BY recall ASC, class_count ASC
          LIMIT 1
        )
        SELECT
          o.evaluation_count,
          o.period_accuracy,
          l.sentiment_label  AS lowest_class_label,
          l.recall           AS lowest_class_recall,
          l.evaluation_count AS lowest_class_count
        FROM overall o
        LEFT JOIN lowest l ON true
        """
        
        row = await self.conn.fetchrow(query, model_id, start_date, end_date)
        
        lowest_class = None
        if row and row["lowest_class_label"]:
            lowest_class = LowestClassInfo(
                sentiment_label=row["lowest_class_label"],
                recall=row["lowest_class_recall"],
                evaluation_count=row["lowest_class_count"],
            )
        
        return SentimentPeriodAccuracyResponse(
            model_id=model_id,
            period_start=period_start,
            period_end=period_end,
            period_accuracy=row["period_accuracy"] if row else None,
            evaluation_count=row["evaluation_count"] if row else 0,
            lowest_class=lowest_class,
        )

    async def get_sentiment_accuracy_trend(
        self,
        model_id: str,
        period_start: str,
        period_end: str,
        granularity: Granularity,
    ) -> SentimentAccuracyTrendResponse:
        """S2: Sentiment Accuracy Trend grouped by time granularity."""
        # Validate granularity to prevent SQL injection
        if granularity not in [Granularity.WEEK, Granularity.MONTH, Granularity.QUARTER]:
            raise BadRequestError(f"Invalid granularity: {granularity}")
        
        start_date = datetime.strptime(period_start, '%Y-%m-%d').date()
        end_date = datetime.strptime(period_end, '%Y-%m-%d').date()
        query = f"""
        SELECT
          DATE_TRUNC('{granularity.value}', se.evaluated_at)             AS bucket,
          COUNT(*)                                                        AS evaluation_count,
          ROUND(
            (SUM(se.is_correct::INT)::FLOAT / NULLIF(COUNT(*), 0) * 100)::NUMERIC,
          2)                                                              AS accuracy
        FROM sentiment_evaluations se
        JOIN sentiment_predictions sp ON sp.id = se.prediction_id
        WHERE sp.model_id       = $1
          AND se.evaluated_at  >= $2
          AND se.evaluated_at  <= $3
        GROUP BY DATE_TRUNC('{granularity.value}', se.evaluated_at)
        ORDER BY bucket ASC
        """
        
        rows = await self.conn.fetch(query, model_id, start_date, end_date)
        
        data = [
            SentimentAccuracyTrendDataPoint(
                bucket=row["bucket"].isoformat() if row["bucket"] else None,
                accuracy=row["accuracy"],
                evaluation_count=row["evaluation_count"] or 0,
            )
            for row in rows
        ]
        
        return SentimentAccuracyTrendResponse(
            model_id=model_id,
            granularity=granularity,
            period_start=period_start,
            period_end=period_end,
            data=data,
        )

    async def get_sentiment_accuracy_by_class(
        self,
        model_id: str,
        period_start: str,
        period_end: str,
        threshold: float = 70.0,
    ) -> PerClassRecallResponse:
        """S3: Per-Class Sentiment Recall sorted by recall ascending."""
        start_date = datetime.strptime(period_start, '%Y-%m-%d').date()
        end_date = datetime.strptime(period_end, '%Y-%m-%d').date()
        query = """
        SELECT
          sl.name                                                         AS sentiment_label,
          COUNT(*)                                                        AS total,
          SUM(CASE WHEN se.is_correct THEN 1 ELSE 0 END)                 AS correct,
          ROUND(
            (SUM(CASE WHEN se.is_correct THEN 1 ELSE 0 END)::FLOAT
            / NULLIF(COUNT(*), 0) * 100)::NUMERIC,
          2)                                                              AS recall
        FROM sentiment_evaluations se
        JOIN sentiment_predictions sp ON sp.id  = se.prediction_id
        JOIN sentiment_labels sl       ON sl.id = se.actual_sentiment_id
        WHERE sp.model_id       = $1
          AND se.evaluated_at  >= $2
          AND se.evaluated_at  <= $3
        GROUP BY sl.id, sl.name
        ORDER BY recall ASC
        """
        
        rows = await self.conn.fetch(query, model_id, start_date, end_date)
        
        data = [
            PerClassRecallDataPoint(
                sentiment_label=row["sentiment_label"],
                recall=row["recall"],
                correct=row["correct"] or 0,
                total=row["total"] or 0,
                below_threshold=row["recall"] < threshold,
            )
            for row in rows
        ]
        
        return PerClassRecallResponse(
            model_id=model_id,
            period_start=period_start,
            period_end=period_end,
            threshold=threshold,
            data=data,
        )
