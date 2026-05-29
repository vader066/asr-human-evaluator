import { format } from 'date-fns'
import type {
  AccuracyByDurationResponse,
  AccuracyDistributionResponse,
  AccuracyTrendResponse,
  Model,
  PerClassRecallResponse,
} from '#/types/analytics'

// ─── T2 / S2 — Multi-Line Trend Chart ─────────────────────────────────────

export function mergeTrendData(
  byModel: Record<string, AccuracyTrendResponse>,
  models: Model[],
): object[] {
  // Collect all unique buckets across all models
  const bucketSet = new Set<string>()
  Object.values(byModel).forEach((m) =>
    m.data.forEach((d) => bucketSet.add(d.bucket)),
  )
  const buckets = Array.from(bucketSet).sort()

  return buckets.map((bucket) => {
    const row: Record<string, string | number | null> = {
      bucket: format(new Date(bucket), 'MMM yyyy'),
    }
    models.forEach((model) => {
      const point = byModel[model.id]?.data.find((d) => d.bucket === bucket)
      row[model.name] = point?.avg_accuracy ?? null
    })
    return row
  })
}

// For sentiment trend: handled inline in component due to different data structure

// ─── T3 — Accuracy by Duration Grouped Bar ────────────────────────────────

export function mergeDurationData(
  byModel: Record<string, AccuracyByDurationResponse>,
  models: Model[],
): object[] {
  const bucketWidth =
    Object.values(byModel)[0]?.bucket_width_seconds ?? 5
  const bucketSet = new Set<number>()
  Object.values(byModel).forEach((m) =>
    m.data.forEach((d) => bucketSet.add(d.bucket_start)),
  )
  const buckets = Array.from(bucketSet).sort((a, b) => a - b)

  return buckets.map((b) => {
    const row: Record<string, string | number | null> = {
      bucket: `${b}–${b + bucketWidth}s`,
    }
    models.forEach((model) => {
      const point = byModel[model.id]?.data.find((d) => d.bucket_start === b)
      row[model.name] = point?.avg_accuracy ?? null
    })
    return row
  })
}

// ─── T5 — Accuracy Distribution Box Plot ──────────────────────────────────

export function buildBoxPlotData(
  byModel: Record<string, AccuracyDistributionResponse>,
  models: Model[],
) {
  return models.map((model) => {
    const d = byModel[model.id]
    if (!d) {
      return {
        name: model.name,
        base: null,
        iqr: null,
        median: null,
        whiskerLow: null,
        whiskerHigh: null,
        outliers: [],
        mean: null,
        q1: null,
        q3: null,
        min: null,
        max: null,
      }
    }
    return {
      name: model.name,
      base: d.q1, // transparent bar base (Y offset)
      iqr: d.q3 && d.q1 ? d.q3 - d.q1 : null, // visible box height
      median: d.median,
      whiskerLow: d.q1 && d.min ? d.q1 - d.min : null, // ErrorBar lower value
      whiskerHigh: d.max && d.q3 ? d.max - d.q3 : null, // ErrorBar upper value
      outliers: d.outliers || [],
      mean: d.mean,
      q1: d.q1,
      q3: d.q3,
      min: d.min,
      max: d.max,
    }
  })
}

// ─── S3 — Per-Class Recall Grouped Bar ───────────────────────────────────

export function mergePerClassData(
  byModel: Record<string, PerClassRecallResponse>,
  models: Model[],
): object[] {
  // Use first model's label order (already sorted by BE)
  const firstModel = models.find((m) => byModel[m.id])
  if (!firstModel) return []
  const labels = byModel[firstModel.id].data.map((d) => d.sentiment_label)

  return labels.map((label) => {
    const row: Record<string, string | number | null> = { label }
    models.forEach((model) => {
      const point = byModel[model.id]?.data.find(
        (d) => d.sentiment_label === label,
      )
      row[model.name] = point?.recall ?? null
    })
    return row
  })
}
