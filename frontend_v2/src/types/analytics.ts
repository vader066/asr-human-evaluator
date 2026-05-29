export type Granularity = 'week' | 'month' | 'quarter'

export interface PeriodState {
  period_start: string // ISO 8601 date string e.g. "2025-01-01"
  period_end: string // ISO 8601 date string e.g. "2025-03-31"
  granularity: Granularity
}

export interface Model {
  id: string
  name: string
}

// Transcription Analytics
export interface TranscriptionPeriodAccuracy {
  model_id: string
  period_start: string
  period_end: string
  period_accuracy: number | null
  evaluation_count: number
}

export interface AccuracyTrendDataPoint {
  bucket: string
  avg_accuracy: number | null
  evaluation_count: number
}

export interface AccuracyTrendResponse {
  model_id: string
  granularity: Granularity
  period_start: string
  period_end: string
  data: AccuracyTrendDataPoint[]
}

export interface AccuracyByDurationDataPoint {
  bucket_start: number
  avg_accuracy: number | null
  evaluation_count: number
}

export interface AccuracyByDurationResponse {
  model_id: string
  bucket_width_seconds: number
  data: AccuracyByDurationDataPoint[]
}

export interface ErrorBreakdownResponse {
  model_id: string
  period_start: string
  period_end: string
  total_errors: number
  substitution_ratio: number | null
  deletion_ratio: number | null
  insertion_ratio: number | null
}

export interface AccuracyDistributionResponse {
  model_id: string
  period_start: string
  period_end: string
  evaluation_count: number
  min: number | null
  q1: number | null
  median: number | null
  q3: number | null
  max: number | null
  mean: number | null
  iqr: number | null
  outliers: number[]
}

// Sentiment Analytics
export interface LowestClassInfo {
  sentiment_label: string
  recall: number
  evaluation_count: number
}

export interface SentimentPeriodAccuracy {
  model_id: string
  period_start: string
  period_end: string
  period_accuracy: number | null
  evaluation_count: number
  lowest_class: LowestClassInfo | null
}

export interface SentimentAccuracyTrendDataPoint {
  bucket: string
  accuracy: number | null
  evaluation_count: number
}

export interface SentimentAccuracyTrendResponse {
  model_id: string
  granularity: Granularity
  period_start: string
  period_end: string
  data: SentimentAccuracyTrendDataPoint[]
}

export interface PerClassRecallDataPoint {
  sentiment_label: string
  recall: number
  correct: number
  total: number
  below_threshold: boolean
}

export interface PerClassRecallResponse {
  model_id: string
  period_start: string
  period_end: string
  threshold: number
  data: PerClassRecallDataPoint[]
}
