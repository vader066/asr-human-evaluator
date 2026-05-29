# Analytics Service Implementation

This document describes the complete implementation of the dashboard analytics endpoints as specified in `ASR_Dashboard_Stats_Plan.md`.

## Architecture

The analytics system follows the existing backend architecture:
- **Schema Layer** (`app/schemas/analytics.py`): Pydantic models for request/response validation
- **Service Layer** (`app/services/analytics_service/`): Business logic and SQL queries
- **Router Layer** (`app/api/router/analytics.py`): HTTP endpoints with authentication
- **Dependency Injection** (`app/api/dependencies.py`): Service instantiation

## Endpoints

All endpoints require authentication (Bearer token) and accept query parameters for:
- `model_id` (UUID): Required on all endpoints
- `period_start` (ISO 8601 date): Required on all endpoints  
- `period_end` (ISO 8601 date): Required on all endpoints
- `granularity` (week/month/quarter): Required on trend endpoints
- `bucket_width_seconds` (int, default 5): Optional on duration endpoint
- `threshold` (float, default 70.0): Optional on sentiment class endpoint

### Transcription Analytics (5 endpoints)

#### 1. Period Accuracy (T1 KPI Card)
```
GET /api/stats/transcription/period-accuracy
```
Returns overall transcription accuracy for a model in a period.
- `period_accuracy`: Mean accuracy percentage (0-100, null if no data)
- `evaluation_count`: Number of evaluations used

#### 2. Accuracy Trend (T2 Line Chart)
```
GET /api/stats/transcription/accuracy-trend?granularity=week|month|quarter
```
Returns accuracy grouped by time buckets.
- `data[]`: Array of {bucket, avg_accuracy, evaluation_count}
- Buckets with no evaluations are omitted

#### 3. Accuracy by Duration (T3 Grouped Bar)
```
GET /api/stats/transcription/accuracy-by-duration?bucket_width_seconds=5
```
Returns accuracy grouped by audio duration buckets.
- `data[]`: Array of {bucket_start, avg_accuracy, evaluation_count}
- Shows accuracy degradation as audio length increases

#### 4. Error Breakdown (T4 Donut)
```
GET /api/stats/transcription/error-breakdown
```
Returns proportions of error types across all evaluations.
- `substitution_ratio`: % of errors that are word substitutions
- `deletion_ratio`: % of errors that are missing words
- `insertion_ratio`: % of errors that are extra words
- Ratios sum to exactly 100% or are null if no errors exist

#### 5. Accuracy Distribution (T5 Box Plot)
```
GET /api/stats/transcription/accuracy-distribution
```
Returns statistical distribution of accuracy scores.
- `min`, `q1`, `median`, `q3`, `max`: Five-number summary
- `mean`: Mean accuracy
- `iqr`: Interquartile range
- `outliers[]`: Scores > 1.5×IQR from quartiles

### Sentiment Analytics (3 endpoints)

#### 6. Period Accuracy (S1 KPI Card)
```
GET /api/stats/sentiment/period-accuracy
```
Returns overall sentiment prediction accuracy.
- `period_accuracy`: Accuracy percentage (0-100, null if no data)
- `evaluation_count`: Number of evaluations
- `lowest_class`: Object with sentiment_label, recall, evaluation_count of worst-performing class

#### 7. Accuracy Trend (S2 Line Chart)
```
GET /api/stats/sentiment/accuracy-trend?granularity=week|month|quarter
```
Returns sentiment accuracy grouped by time buckets.
- `data[]`: Array of {bucket, accuracy, evaluation_count}

#### 8. Per-Class Recall (S3 Grouped Bar)
```
GET /api/stats/sentiment/accuracy-by-class?threshold=70.0
```
Returns recall for each sentiment class (sorted by recall ascending).
- `data[]`: Array of {sentiment_label, recall, correct, total, below_threshold}
- `below_threshold`: Boolean indicating if recall < threshold parameter
- Classes with no evaluations in period are omitted

## Implementation Details

### Null Discipline
- All metrics return `null` when the denominator is zero
- Frontend converts `null` to "N/A" for display
- Never returns `0` for undefined values

### Accuracy Calculation
```
WER = (substitutions + deletions + insertions) / reference_words
Individual Accuracy = MAX(0, 1 - WER) × 100  (clamped to prevent negatives)
Period Accuracy = AVG(Individual Accuracy for all evaluations in period)
```

### Error Ratio Calculation
Computed in application layer after SQL aggregation to guarantee sum = 100%:
```
total_errors = substitutions + deletions + insertions
IF total_errors > 0:
  substitution_ratio = (substitutions / total_errors) × 100
  deletion_ratio = (deletions / total_errors) × 100
  insertion_ratio = (insertions / total_errors) × 100
ELSE:
  ratios are null
```

### Security
- Granularity parameter validated against enum before SQL interpolation (prevents injection)
- All endpoints require authentication
- Database connection from request pool (no hardcoded credentials)
- Query parameters properly parameterized

### Performance
All queries use:
- Indexed columns: `evaluated_at`, `model_id`
- Aggregation in database (no Python-side sorting of large datasets)
- CTEs for complex calculations (T5 accuracy distribution)
- DATE_TRUNC with validated granularity for time buckets

## Files Created

1. **app/schemas/analytics.py**
   - Request/response Pydantic models
   - Granularity enum
   - All schemas with proper validation and field descriptions

2. **app/services/analytics_service/index.py**
   - AnalyticsService class
   - 8 methods (5 transcription + 3 sentiment)
   - Exact SQL queries from plan
   - Application-layer calculations for ratios

3. **app/api/router/analytics.py**
   - FastAPI router with 8 endpoints
   - Query parameter definitions with descriptions
   - Proper error handling
   - OpenAPI documentation

## Files Modified

1. **app/api/dependencies.py**
   - Added AnalyticsService import
   - Added get_analytics_service dependency injection function

2. **app/main.py**
   - Added analytics router import
   - Registered analytics router (mounted at /api/stats)

## Database Requirements

The implementation expects these tables (created by migrations):
- `transcription_evaluations`: Contains WER data (substitution_count, deletion_count, insertion_count, reference_word_count, evaluated_at)
- `transcriptions`: Links evaluations to models (model_id)
- `audio_files`: Contains audio duration (duration_seconds)
- `sentiment_evaluations`: Contains prediction correctness (is_correct, evaluated_at, prediction_id, actual_sentiment_id)
- `sentiment_predictions`: Links evaluations to models (model_id)
- `sentiment_labels`: Contains sentiment class names

## Testing

All endpoints are accessible via:
```
http://localhost:8000/docs  # Interactive OpenAPI documentation
```

Example request:
```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:8000/api/stats/transcription/period-accuracy?model_id=<uuid>&period_start=2025-01-01&period_end=2025-03-31"
```

## Notes

- All endpoints return period_filtered data based on `evaluated_at` timestamp
- Evaluation counts are provided for confidence indication (fewer evaluations = lower confidence)
- Missing classes in sentiment results are intentional (omit rather than zero)
- The plan is fully implemented with no shortcuts or approximations
