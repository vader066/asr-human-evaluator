import api from '#/services/auth/client'
import type { PeriodState } from '#/types/analytics'

// ─── Shared param builder ───────────────────────────────────────────────────

function periodParams(
  modelId: string,
  period: PeriodState,
): Record<string, string> {
  return {
    model_id: modelId,
    period_start: period.period_start,
    period_end: period.period_end,
  }
}

function trendParams(
  modelId: string,
  period: PeriodState,
): Record<string, string> {
  return {
    ...periodParams(modelId, period),
    granularity: period.granularity,
  }
}

// ─── Models ─────────────────────────────────────────────────────────────────

export const fetchModels = () =>
  api.get('/api/stats/models').then((res) => res.data)

// ─── Transcription ──────────────────────────────────────────────────────────

export const fetchTranscriptionPeriodAccuracy = (
  modelId: string,
  period: PeriodState,
) =>
  api
    .get('/api/stats/transcription/period-accuracy', {
      params: periodParams(modelId, period),
    })
    .then((res) => res.data)

export const fetchAccuracyTrend = (modelId: string, period: PeriodState) =>
  api
    .get('/api/stats/transcription/accuracy-trend', {
      params: trendParams(modelId, period),
    })
    .then((res) => res.data)

export const fetchAccuracyByDuration = (
  modelId: string,
  period: PeriodState,
) =>
  api
    .get('/api/stats/transcription/accuracy-by-duration', {
      params: periodParams(modelId, period),
    })
    .then((res) => res.data)

export const fetchErrorBreakdown = (modelId: string, period: PeriodState) =>
  api
    .get('/api/stats/transcription/error-breakdown', {
      params: periodParams(modelId, period),
    })
    .then((res) => res.data)

export const fetchAccuracyDistribution = (
  modelId: string,
  period: PeriodState,
) =>
  api
    .get('/api/stats/transcription/accuracy-distribution', {
      params: periodParams(modelId, period),
    })
    .then((res) => res.data)

// ─── Sentiment ───────────────────────────────────────────────────────────────

export const fetchSentimentPeriodAccuracy = (
  modelId: string,
  period: PeriodState,
) =>
  api
    .get('/api/stats/sentiment/period-accuracy', {
      params: periodParams(modelId, period),
    })
    .then((res) => res.data)

export const fetchSentimentTrend = (modelId: string, period: PeriodState) =>
  api
    .get('/api/stats/sentiment/accuracy-trend', {
      params: trendParams(modelId, period),
    })
    .then((res) => res.data)

export const fetchPerClassRecall = (
  modelId: string,
  period: PeriodState,
  threshold: number = 70,
) =>
  api
    .get('/api/stats/sentiment/accuracy-by-class', {
      params: {
        ...periodParams(modelId, period),
        threshold: String(threshold),
      },
    })
    .then((res) => res.data)
