# ASR Dashboard — Visual Plan & Statistics Specification

## Approach

This document works **backwards from the frontend visuals** to define:
1. What the user sees (the visual and its purpose)
2. The **final statistics** exposed as API endpoints (consumed directly by the frontend)
3. The **intermediate calculations** needed to produce them (internal, never exposed)

Intermediate values are computed inside the endpoint handler or as CTEs in SQL.
They are not separate endpoints and the frontend never calls them directly.

---

## Period Selector — Global Convention

Every endpoint in both modules accepts:

| Param | Type | Notes |
|---|---|---|
| `model_id` | UUID / SERIAL | Required. One model per call (frontend calls per model then merges for comparison views) |
| `period_start` | ISO 8601 date | Required |
| `period_end` | ISO 8601 date | Required |
| `granularity` | `week` \| `month` \| `quarter` | Required for trend endpoints only |

The period selector on the dashboard sets `period_start`, `period_end`, and `granularity` globally and passes them to every chart. All endpoints must filter consistently on `evaluated_at` using these values.

---

---

# Module 1 — Transcription Evaluation

## Visuals & Their Purpose

| # | Visual | Purpose |
|---|---|---|
| T1 | Model Accuracy KPI Cards | Headline accuracy per model for the selected period |
| T2 | Accuracy Trend Line Chart | How accuracy moves over time per model |
| T3 | Accuracy by Audio Duration — Grouped Bar Chart | How each model degrades (or not) as audio length increases |
| T4 | Error Breakdown — Donut Charts | What proportion of errors are substitutions, deletions, insertions |
| T5 | Accuracy Distribution — Box Plot | Spread and consistency of accuracy scores per model |

---

## T1 — Model Accuracy KPI Card

### What the frontend shows
One card per model. Displays a single headline accuracy percentage for the selected period, and the number of evaluations it is based on (so the reader can judge confidence).

### Final Statistic — `GET /api/stats/transcription/period-accuracy`

**Name:** Period Accuracy
**Description:** The overall transcription accuracy of a model within a selected period, computed as the arithmetic mean of all individual transcription accuracy scores recorded during that period. Each individual score is the complement of the Word Error Rate for one evaluation, clamped to zero to prevent negative values.

**Response:**
```json
{
  "model_id": "uuid",
  "period_start": "2025-01-01",
  "period_end":   "2025-03-31",
  "period_accuracy": 88.45,
  "evaluation_count": 214
}
```

- `period_accuracy` — `FLOAT`, 0–100. `null` if `evaluation_count = 0`.
- `evaluation_count` — `INTEGER`. Frontend renders this as a confidence indicator beneath the headline figure.

### Intermediate Calculations (internal — not exposed)

| Name | Description | Formula |
|---|---|---|
| Word Error Rate | Error rate for a single evaluation | `WERᵢ = (Sᵢ + Dᵢ + Iᵢ) / Rᵢ` |
| Individual Accuracy | Accuracy for a single evaluation, clamped | `Accᵢ = MAX(0, 1 − WERᵢ) × 100` |
| Period Accuracy | Mean of all individual accuracies in period | `AvgAcc = (1 / N) × Σ Accᵢ` |

**SQL (full path):**
```sql
SELECT
  COUNT(*)                                                        AS evaluation_count,
  ROUND(
    AVG(
      GREATEST(0,
        1.0 - (te.substitution_count + te.deletion_count + te.insertion_count)::FLOAT
              / NULLIF(te.reference_word_count, 0)
      )
    ) * 100,
  2)                                                              AS period_accuracy
FROM transcription_evaluations te
JOIN transcriptions t ON t.id = te.transcription_id
WHERE t.model_id       = :model_id
  AND te.evaluated_at >= :period_start
  AND te.evaluated_at <= :period_end;
```

---

## T2 — Accuracy Trend Line Chart

### What the frontend shows
A multi-line chart with one line per model. X-axis is time bucketed by `granularity` (week / month / quarter). Y-axis is accuracy (0–100%). Each data point also carries an evaluation count — points with low counts are rendered with reduced opacity or a dashed segment to signal lower confidence. The chart makes divergence and trajectories between models immediately visible.

### Final Statistic — `GET /api/stats/transcription/accuracy-trend`

**Name:** Accuracy Trend
**Description:** The arithmetic mean transcription accuracy of a model, grouped into time buckets of the selected granularity across the selected period. Each bucket represents the average individual transcription accuracy of all evaluations whose `evaluated_at` falls within that bucket. Buckets with zero evaluations are omitted entirely rather than plotted as zero, which would be misleading.

**Response:**
```json
{
  "model_id": "uuid",
  "granularity": "month",
  "period_start": "2025-01-01",
  "period_end":   "2025-06-30",
  "data": [
    { "bucket": "2025-01-01T00:00:00Z", "avg_accuracy": 85.30, "evaluation_count": 48 },
    { "bucket": "2025-02-01T00:00:00Z", "avg_accuracy": 87.10, "evaluation_count": 61 },
    { "bucket": "2025-03-01T00:00:00Z", "avg_accuracy": 89.44, "evaluation_count": 55 }
  ]
}
```

- `bucket` — ISO timestamp of the period start (e.g. first day of the month).
- `avg_accuracy` — `FLOAT`, 0–100. `null` buckets are omitted from the array.
- `evaluation_count` — `INTEGER`. Passed to the frontend so it can render low-confidence points differently.

### Intermediate Calculations (internal — not exposed)

| Name | Description | Formula |
|---|---|---|
| Word Error Rate | Error rate for a single evaluation | `WERᵢ = (Sᵢ + Dᵢ + Iᵢ) / Rᵢ` |
| Individual Accuracy | Accuracy for a single evaluation, clamped | `Accᵢ = MAX(0, 1 − WERᵢ) × 100` |
| Bucket Assignment | Map each evaluation to its time bucket | `DATE_TRUNC(:granularity, evaluated_at)` |
| Bucket Average | Mean accuracy within a bucket | `AVG(Accᵢ)` grouped by bucket |

**SQL (full path):**
```sql
SELECT
  DATE_TRUNC(:granularity, te.evaluated_at)                       AS bucket,
  COUNT(*)                                                        AS evaluation_count,
  ROUND(
    AVG(
      GREATEST(0,
        1.0 - (te.substitution_count + te.deletion_count + te.insertion_count)::FLOAT
              / NULLIF(te.reference_word_count, 0)
      )
    ) * 100,
  2)                                                              AS avg_accuracy
FROM transcription_evaluations te
JOIN transcriptions t ON t.id = te.transcription_id
WHERE t.model_id       = :model_id
  AND te.evaluated_at >= :period_start
  AND te.evaluated_at <= :period_end
GROUP BY DATE_TRUNC(:granularity, te.evaluated_at)
ORDER BY bucket ASC;
```

> Note: `:granularity` must be validated in the application layer to one of `week`, `month`, `quarter` before interpolation into SQL to prevent injection.

---

## T3 — Accuracy by Audio Duration — Grouped Bar Chart

### What the frontend shows
A grouped bar chart. Each group on the X-axis is a duration bucket (0–5s, 5–10s, … 25–30s). Within each group, one bar per model. Y-axis is average accuracy. Shows immediately whether accuracy degrades as audio gets longer, and whether models diverge at specific durations.

### Final Statistic — `GET /api/stats/transcription/accuracy-by-duration`

**Name:** Accuracy by Audio Duration
**Description:** The mean transcription accuracy of a model grouped into fixed-width audio duration buckets. Each evaluation is assigned to a bucket based on the duration of its source audio file. The bucket width is configurable with a default of 5 seconds, yielding six buckets across the 0–30 second range. Buckets with no evaluations for a model are omitted from that model's response.

**Response:**
```json
{
  "model_id": "uuid",
  "bucket_width_seconds": 5,
  "data": [
    { "bucket_start": 0,  "avg_accuracy": 94.20, "evaluation_count": 18 },
    { "bucket_start": 5,  "avg_accuracy": 91.05, "evaluation_count": 35 },
    { "bucket_start": 10, "avg_accuracy": 87.60, "evaluation_count": 29 },
    { "bucket_start": 15, "avg_accuracy": 83.40, "evaluation_count": 22 },
    { "bucket_start": 20, "avg_accuracy": 79.10, "evaluation_count": 14 },
    { "bucket_start": 25, "avg_accuracy": 74.55, "evaluation_count": 9  }
  ]
}
```

### Intermediate Calculations (internal — not exposed)

| Name | Description | Formula |
|---|---|---|
| Word Error Rate | Error rate for a single evaluation | `WERᵢ = (Sᵢ + Dᵢ + Iᵢ) / Rᵢ` |
| Individual Accuracy | Accuracy for a single evaluation, clamped | `Accᵢ = MAX(0, 1 − WERᵢ) × 100` |
| Bucket Assignment | Map each evaluation to its duration bucket | `FLOOR(duration_seconds / w) × w` |
| Bucket Average | Mean accuracy within a bucket | `AVG(Accᵢ)` grouped by bucket |

**SQL (full path):**
```sql
SELECT
  FLOOR(af.duration_seconds / :bucket_width) * :bucket_width     AS bucket_start,
  COUNT(*)                                                        AS evaluation_count,
  ROUND(
    AVG(
      GREATEST(0,
        1.0 - (te.substitution_count + te.deletion_count + te.insertion_count)::FLOAT
              / NULLIF(te.reference_word_count, 0)
      )
    ) * 100,
  2)                                                              AS avg_accuracy
FROM transcription_evaluations te
JOIN transcriptions t  ON t.id  = te.transcription_id
JOIN audio_files af    ON af.id = t.audio_file_id
WHERE t.model_id       = :model_id
  AND te.evaluated_at >= :period_start
  AND te.evaluated_at <= :period_end
GROUP BY FLOOR(af.duration_seconds / :bucket_width) * :bucket_width
ORDER BY bucket_start ASC;
```

---

## T4 — Error Breakdown — Donut Charts

### What the frontend shows
One donut chart per model, displayed side by side. Three slices per donut: Substitutions (wrong words), Deletions (missing words), Insertions (extra words). The slices always sum to 100%. Lets you compare not just how much each model errs, but what kind of errors it makes.

### Final Statistic — `GET /api/stats/transcription/error-breakdown`

**Name:** Error Breakdown
**Description:** Of all errors made by a model within the selected period, the proportion that are substitutions (wrong words), deletions (missing words), and insertions (extra words). Computed on aggregated totals across all evaluations in the period — not as an average of per-evaluation ratios — to avoid distortion by short transcriptions. All three ratios always sum to 100%. Returns `null` for all ratios if the model made zero errors in the period.

**Response:**
```json
{
  "model_id": "uuid",
  "period_start": "2025-01-01",
  "period_end":   "2025-03-31",
  "total_errors": 284,
  "substitution_ratio": 53.17,
  "deletion_ratio": 31.34,
  "insertion_ratio": 15.49
}
```

- All three ratios are `null` when `total_errors = 0`. Frontend renders `"N/A"`.
- Ratios are computed in the application layer (not in SQL) to guarantee they sum to exactly 100% without floating-point drift.

### Intermediate Calculations (internal — not exposed)

| Name | Description | Formula |
|---|---|---|
| Total Substitutions | Aggregate substitution count for the period | `SUM(substitution_count)` |
| Total Deletions | Aggregate deletion count for the period | `SUM(deletion_count)` |
| Total Insertions | Aggregate insertion count for the period | `SUM(insertion_count)` |
| Total Errors | Sum of all three error types | `E = S_total + D_total + I_total` |
| Substitution Ratio | Share of errors that are substitutions | `S_total / E × 100` |
| Deletion Ratio | Share of errors that are deletions | `D_total / E × 100` |
| Insertion Ratio | Share of errors that are insertions | `I_total / E × 100` |

**SQL (aggregates only — ratios computed in application layer):**
```sql
SELECT
  SUM(te.substitution_count)                                      AS total_substitutions,
  SUM(te.deletion_count)                                          AS total_deletions,
  SUM(te.insertion_count)                                         AS total_insertions,
  SUM(te.substitution_count + te.deletion_count + te.insertion_count) AS total_errors
FROM transcription_evaluations te
JOIN transcriptions t ON t.id = te.transcription_id
WHERE t.model_id       = :model_id
  AND te.evaluated_at >= :period_start
  AND te.evaluated_at <= :period_end;
```

**Application layer (after SQL):**
```js
if (total_errors === 0) return { substitution_ratio: null, deletion_ratio: null, insertion_ratio: null };
substitution_ratio = round((total_substitutions / total_errors) * 100, 2);
deletion_ratio     = round((total_deletions     / total_errors) * 100, 2);
insertion_ratio    = round((total_insertions    / total_errors) * 100, 2);
// These three always sum to 100 by construction
```

---

## T5 — Accuracy Distribution — Box Plot

### What the frontend shows
One box plot per model. Shows minimum, 25th percentile (Q1), median (Q2), 75th percentile (Q3), and maximum of individual accuracy scores within the selected period. Outliers (scores more than 1.5× IQR below Q1 or above Q3) are plotted as individual points. Reveals whether a model is consistent or swings between very good and very poor transcriptions.

### Final Statistic — `GET /api/stats/transcription/accuracy-distribution`

**Name:** Accuracy Distribution
**Description:** The statistical distribution of individual transcription accuracy scores for a model within the selected period. Returns the five-number summary (min, Q1, median, Q3, max) and the mean, along with the evaluation count. Outlier values — individual accuracy scores falling more than 1.5× the interquartile range below Q1 or above Q3 — are returned as a separate array for the frontend to plot as individual points.

**Response:**
```json
{
  "model_id": "uuid",
  "period_start": "2025-01-01",
  "period_end":   "2025-03-31",
  "evaluation_count": 214,
  "min": 12.50,
  "q1": 81.30,
  "median": 89.10,
  "q3": 94.70,
  "max": 100.00,
  "mean": 88.45,
  "iqr": 13.40,
  "outliers": [12.50, 18.20, 21.00]
}
```

- All values are `null` if `evaluation_count = 0`.
- `outliers` is an empty array `[]` when there are none.

### Intermediate Calculations (internal — not exposed)

| Name | Description | Formula |
|---|---|---|
| Word Error Rate | Error rate for a single evaluation | `WERᵢ = (Sᵢ + Dᵢ + Iᵢ) / Rᵢ` |
| Individual Accuracy | Accuracy for a single evaluation, clamped | `Accᵢ = MAX(0, 1 − WERᵢ) × 100` |
| Q1 / Median / Q3 | Percentile values of the accuracy score set | `PERCENTILE_CONT(0.25/0.5/0.75) WITHIN GROUP (ORDER BY Accᵢ)` |
| IQR | Interquartile range | `Q3 − Q1` |
| Outlier Bounds | Thresholds beyond which a score is an outlier | `lower = Q1 − 1.5 × IQR`, `upper = Q3 + 1.5 × IQR` |
| Outliers | Individual scores outside the outlier bounds | Scores where `Accᵢ < lower OR Accᵢ > upper` |

**SQL (full path using CTEs):**
```sql
WITH scores AS (
  SELECT
    GREATEST(0,
      1.0 - (te.substitution_count + te.deletion_count + te.insertion_count)::FLOAT
            / NULLIF(te.reference_word_count, 0)
    ) * 100                                                       AS accuracy
  FROM transcription_evaluations te
  JOIN transcriptions t ON t.id = te.transcription_id
  WHERE t.model_id       = :model_id
    AND te.evaluated_at >= :period_start
    AND te.evaluated_at <= :period_end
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
  -- Outlier bounds computed in application layer using q1, q3, iqr
  ARRAY(
    SELECT ROUND(accuracy::NUMERIC, 2)
    FROM scores
    WHERE accuracy < p.q1 - 1.5 * (p.q3 - p.q1)
       OR accuracy > p.q3 + 1.5 * (p.q3 - p.q1)
    ORDER BY accuracy
  )                                                              AS outliers
FROM percentiles p;
```

---
---

# Module 2 — Sentiment Analysis Evaluation

## Visuals & Their Purpose

| # | Visual | Purpose |
|---|---|---|
| S1 | Sentiment Accuracy KPI Cards | Headline sentiment accuracy per model for the selected period |
| S2 | Sentiment Accuracy Trend Line Chart | How sentiment accuracy moves over time per model |
| S3 | Per-Class Recall — Grouped Bar Chart | How reliably each model detects each sentiment class, sorted by recall ascending with a threshold line |

---

## S1 — Sentiment Accuracy KPI Card

### What the frontend shows
One card per model. Displays the overall sentiment prediction accuracy for the selected period as a percentage. Also displays the lowest-performing sentiment class as a callout (e.g. *"Lowest: Jealous — 22%"*) so the headline insight is visible without opening the per-class chart. Evaluation count shown beneath as a confidence indicator.

### Final Statistics — two values, one endpoint

**Endpoint:** `GET /api/stats/sentiment/period-accuracy`

**Name:** Period Sentiment Accuracy
**Description:** The proportion of all sentiment predictions for a model, within the selected period, that were confirmed correct by a human evaluator. Expressed as a percentage. Also returns the sentiment class with the lowest per-class recall in the period for use as a KPI card callout. Returns `null` if no evaluations exist in the period.

**Response:**
```json
{
  "model_id": "uuid",
  "period_start": "2025-01-01",
  "period_end":   "2025-03-31",
  "period_accuracy": 84.76,
  "evaluation_count": 210,
  "lowest_class": {
    "sentiment_label": "Jealous",
    "recall": 22.00,
    "evaluation_count": 15
  }
}
```

- `period_accuracy` — `FLOAT`, 0–100. `null` if `evaluation_count = 0`.
- `lowest_class` — the sentiment class with the lowest recall in the period. `null` if no evaluations. If two classes tie, return the one with fewer total instances (less data = less confidence). If a class has `evaluation_count = 0` in the period it is excluded from the lowest-class calculation entirely.

### Intermediate Calculations (internal — not exposed)

| Name | Description | Formula |
|---|---|---|
| Correct Count | Number of evaluations confirmed correct | `SUM(is_correct::INT)` |
| Period Accuracy | Overall accuracy for the period | `Correct Count / Total Count × 100` |
| Per-Class Recall | Recall for each sentiment class (see S3) | `Recallᶜ = correct_c / total_c × 100` |
| Lowest Class | Class with minimum recall | `MIN(Recallᶜ)` across classes with `total_c ≥ 1` |

**SQL (full path using CTEs):**
```sql
WITH overall AS (
  SELECT
    COUNT(*)                                                      AS evaluation_count,
    ROUND(
      SUM(se.is_correct::INT)::FLOAT / NULLIF(COUNT(*), 0) * 100,
    2)                                                            AS period_accuracy
  FROM sentiment_evaluations se
  JOIN sentiment_predictions sp ON sp.id = se.prediction_id
  WHERE sp.model_id       = :model_id
    AND se.evaluated_at  >= :period_start
    AND se.evaluated_at  <= :period_end
),
per_class AS (
  SELECT
    sl.name                                                       AS sentiment_label,
    COUNT(*)                                                      AS class_count,
    ROUND(
      SUM(CASE WHEN se.is_correct THEN 1 ELSE 0 END)::FLOAT
      / NULLIF(COUNT(*), 0) * 100,
    2)                                                            AS recall
  FROM sentiment_evaluations se
  JOIN sentiment_predictions sp ON sp.id  = se.prediction_id
  JOIN sentiment_labels sl       ON sl.id = se.actual_sentiment_id
  WHERE sp.model_id       = :model_id
    AND se.evaluated_at  >= :period_start
    AND se.evaluated_at  <= :period_end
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
LEFT JOIN lowest l ON true;
```

---

## S2 — Sentiment Accuracy Trend Line Chart

### What the frontend shows
A multi-line chart with one line per model. X-axis is time bucketed by `granularity`. Y-axis is sentiment accuracy (0–100%). Each data point carries an evaluation count for the same low-confidence rendering treatment as the transcription trend. Allows comparison of whether models improve or diverge in sentiment detection over time.

### Final Statistic — `GET /api/stats/sentiment/accuracy-trend`

**Name:** Sentiment Accuracy Trend
**Description:** The overall sentiment prediction accuracy of a model, grouped into time buckets of the selected granularity across the selected period. Each bucket value is the proportion of evaluations within that bucket that were confirmed correct. Buckets with zero evaluations are omitted from the response.

**Response:**
```json
{
  "model_id": "uuid",
  "granularity": "month",
  "period_start": "2025-01-01",
  "period_end":   "2025-06-30",
  "data": [
    { "bucket": "2025-01-01T00:00:00Z", "accuracy": 81.20, "evaluation_count": 44 },
    { "bucket": "2025-02-01T00:00:00Z", "accuracy": 83.50, "evaluation_count": 58 },
    { "bucket": "2025-03-01T00:00:00Z", "accuracy": 86.10, "evaluation_count": 52 }
  ]
}
```

### Intermediate Calculations (internal — not exposed)

| Name | Description | Formula |
|---|---|---|
| Bucket Assignment | Map each evaluation to its time bucket | `DATE_TRUNC(:granularity, evaluated_at)` |
| Correct Count per Bucket | Confirmed correct evaluations in the bucket | `SUM(is_correct::INT)` |
| Bucket Accuracy | Accuracy within the bucket | `Correct Count / Total Count × 100` |

**SQL (full path):**
```sql
SELECT
  DATE_TRUNC(:granularity, se.evaluated_at)                       AS bucket,
  COUNT(*)                                                        AS evaluation_count,
  ROUND(
    SUM(se.is_correct::INT)::FLOAT / NULLIF(COUNT(*), 0) * 100,
  2)                                                              AS accuracy
FROM sentiment_evaluations se
JOIN sentiment_predictions sp ON sp.id = se.prediction_id
WHERE sp.model_id       = :model_id
  AND se.evaluated_at  >= :period_start
  AND se.evaluated_at  <= :period_end
GROUP BY DATE_TRUNC(:granularity, se.evaluated_at)
ORDER BY bucket ASC;
```

---

## S3 — Per-Class Recall — Grouped Bar Chart

### What the frontend shows
A grouped bar chart. X-axis is sentiment class labels, **sorted by recall ascending** (worst on the left). Within each class, one bar per model. Y-axis is recall (0–100%). A horizontal threshold line at a configurable percentage (default 70%) marks the "struggling" zone — bars below it are coloured red/amber, bars above are green. Classes not present in the period for a model are shown as `"N/A"` rather than `0%`.

### Final Statistic — `GET /api/stats/sentiment/accuracy-by-class`

**Name:** Per-Class Sentiment Recall
**Description:** For each sentiment class present in the selected period, the proportion of evaluations where the ground-truth sentiment was that class and the model predicted it correctly. This is per-class recall (sensitivity). Classes with no evaluations in the period are omitted — the frontend renders absent classes as N/A, not 0%. Results are sorted by recall ascending so the frontend can render worst-to-best left-to-right without additional sorting.

**Response:**
```json
{
  "model_id": "uuid",
  "period_start": "2025-01-01",
  "period_end":   "2025-03-31",
  "threshold": 70.00,
  "data": [
    { "sentiment_label": "Jealous", "recall": 22.00, "correct": 3,  "total": 15, "below_threshold": true  },
    { "sentiment_label": "Angry",   "recall": 76.32, "correct": 29, "total": 38, "below_threshold": false },
    { "sentiment_label": "Sad",     "recall": 77.78, "correct": 21, "total": 27, "below_threshold": false },
    { "sentiment_label": "Neutral", "recall": 86.21, "correct": 50, "total": 58, "below_threshold": false },
    { "sentiment_label": "Happy",   "recall": 90.28, "correct": 65, "total": 72, "below_threshold": false }
  ]
}
```

- `recall` — `FLOAT`, 0–100. Never `null` in the array (classes with `total = 0` are omitted entirely).
- `below_threshold` — `BOOLEAN`. Computed in the application layer: `recall < threshold`. Frontend uses this to colour the bar without needing to re-evaluate the threshold.
- `threshold` — echoed back from the query param (default `70.0`) so the frontend knows where to draw the reference line.

**Additional query param:** `threshold` (FLOAT, default `70.0`)

### Intermediate Calculations (internal — not exposed)

| Name | Description | Formula |
|---|---|---|
| Class Total | Evaluations where ground-truth was class c | `COUNT(*) WHERE actual_sentiment = c` |
| Class Correct | Evaluations where ground-truth was c AND model was correct | `SUM(is_correct) WHERE actual_sentiment = c` |
| Per-Class Recall | Recall for class c | `Recallᶜ = Class Correct / Class Total × 100` |
| Below Threshold | Whether recall falls below the threshold | `Recallᶜ < threshold` (application layer) |

**SQL (full path):**
```sql
SELECT
  sl.name                                                         AS sentiment_label,
  COUNT(*)                                                        AS total,
  SUM(CASE WHEN se.is_correct THEN 1 ELSE 0 END)                 AS correct,
  ROUND(
    SUM(CASE WHEN se.is_correct THEN 1 ELSE 0 END)::FLOAT
    / NULLIF(COUNT(*), 0) * 100,
  2)                                                              AS recall
FROM sentiment_evaluations se
JOIN sentiment_predictions sp ON sp.id  = se.prediction_id
JOIN sentiment_labels sl       ON sl.id = se.actual_sentiment_id
WHERE sp.model_id       = :model_id
  AND se.evaluated_at  >= :period_start
  AND se.evaluated_at  <= :period_end
GROUP BY sl.id, sl.name
ORDER BY recall ASC;
```

**Application layer (after SQL):**
```js
data = rows.map(row => ({
  ...row,
  below_threshold: row.recall < threshold
}));
```

---

## Summary — All Endpoints

### Transcription

| Endpoint | Visual | Returns |
|---|---|---|
| `GET /api/stats/transcription/period-accuracy` | T1 KPI Card | `period_accuracy`, `evaluation_count` |
| `GET /api/stats/transcription/accuracy-trend` | T2 Line Chart | Array of `{ bucket, avg_accuracy, evaluation_count }` |
| `GET /api/stats/transcription/accuracy-by-duration` | T3 Grouped Bar | Array of `{ bucket_start, avg_accuracy, evaluation_count }` |
| `GET /api/stats/transcription/error-breakdown` | T4 Donut | `substitution_ratio`, `deletion_ratio`, `insertion_ratio`, `total_errors` |
| `GET /api/stats/transcription/accuracy-distribution` | T5 Box Plot | `min`, `q1`, `median`, `q3`, `max`, `mean`, `iqr`, `outliers[]` |

### Sentiment

| Endpoint | Visual | Returns |
|---|---|---|
| `GET /api/stats/sentiment/period-accuracy` | S1 KPI Card | `period_accuracy`, `evaluation_count`, `lowest_class{}` |
| `GET /api/stats/sentiment/accuracy-trend` | S2 Line Chart | Array of `{ bucket, accuracy, evaluation_count }` |
| `GET /api/stats/sentiment/accuracy-by-class` | S3 Grouped Bar | Array of `{ sentiment_label, recall, correct, total, below_threshold }` |

---

## Implementation Notes

- **Intermediate values are never exposed as endpoints.** WER, individual Accᵢ, bucket assignments, and class totals are always computed inside a single query (via CTEs or subqueries) and only the final aggregated values are returned.
- **Null discipline:** Return `null` for any metric where the denominator is zero. Never return `0` for an undefined value. The frontend converts `null` to `"N/A"`.
- **Evaluation count on every endpoint:** Every response includes `evaluation_count` for the period so the frontend can render low-confidence states (few evaluations = lighter styling, tooltip warning).
- **Period selector drives everything:** All eight endpoints accept the same `period_start` / `period_end`. The dashboard calls them all with the same values when the period changes.
- **Indexes to confirm before deploying:** `transcription_evaluations.evaluated_at`, `transcriptions.model_id`, `sentiment_evaluations.evaluated_at`, `sentiment_predictions.model_id`. Without these, period-filtered queries will do full table scans.
