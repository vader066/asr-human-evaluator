import { useQueries } from '@tanstack/react-query'
import type {
  AccuracyByDurationResponse,
  AccuracyDistributionResponse,
  AccuracyTrendResponse,
  ErrorBreakdownResponse,
  Model,
  PerClassRecallResponse,
  PeriodState,
  SentimentAccuracyTrendResponse,
  SentimentPeriodAccuracy,
  TranscriptionPeriodAccuracy,
} from '#/types/analytics'
import * as svc from '#/services/analyticsService'

// ─── Helper ──────────────────────────────────────────────────────────────────

function usePerModelQueries<T>(
  queryKeyPrefix: string,
  models: Model[],
  period: PeriodState,
  fetchFn: (modelId: string, period: PeriodState) => Promise<T>,
) {
  const results = useQueries({
    queries: models.map((model) => ({
      queryKey: [queryKeyPrefix, model.id, period],
      queryFn: () => fetchFn(model.id, period),
      enabled: models.length > 0,
      staleTime: 5 * 60 * 1000, // 5 min — analytics data doesn't change mid-session
    })),
  })

  const isLoading = results.some((r) => r.isLoading)
  const isError = results.some((r) => r.isError)

  const data: Record<string, T> = {}
  results.forEach((result, i) => {
    if (result.data) data[models[i].id] = result.data
  })

  return { data, isLoading, isError }
}

// ─── Transcription hooks ──────────────────────────────────────────────────────

export const useTranscriptionPeriodAccuracy = (
  models: Model[],
  period: PeriodState,
) =>
  usePerModelQueries<TranscriptionPeriodAccuracy>(
    'txn-period-accuracy',
    models,
    period,
    svc.fetchTranscriptionPeriodAccuracy,
  )

export const useAccuracyTrend = (models: Model[], period: PeriodState) =>
  usePerModelQueries<AccuracyTrendResponse>(
    'txn-accuracy-trend',
    models,
    period,
    svc.fetchAccuracyTrend,
  )

export const useAccuracyByDuration = (models: Model[], period: PeriodState) =>
  usePerModelQueries<AccuracyByDurationResponse>(
    'txn-accuracy-by-duration',
    models,
    period,
    svc.fetchAccuracyByDuration,
  )

export const useErrorBreakdown = (models: Model[], period: PeriodState) =>
  usePerModelQueries<ErrorBreakdownResponse>(
    'txn-error-breakdown',
    models,
    period,
    svc.fetchErrorBreakdown,
  )

export const useAccuracyDistribution = (models: Model[], period: PeriodState) =>
  usePerModelQueries<AccuracyDistributionResponse>(
    'txn-accuracy-distribution',
    models,
    period,
    svc.fetchAccuracyDistribution,
  )

// ─── Sentiment hooks ──────────────────────────────────────────────────────────

export const useSentimentPeriodAccuracy = (
  models: Model[],
  period: PeriodState,
) =>
  usePerModelQueries<SentimentPeriodAccuracy>(
    'snt-period-accuracy',
    models,
    period,
    svc.fetchSentimentPeriodAccuracy,
  )

export const useSentimentTrend = (models: Model[], period: PeriodState) =>
  usePerModelQueries<SentimentAccuracyTrendResponse>(
    'snt-accuracy-trend',
    models,
    period,
    svc.fetchSentimentTrend,
  )

export const usePerClassRecall = (
  models: Model[],
  period: PeriodState,
  threshold: number,
) =>
  usePerModelQueries<PerClassRecallResponse>(
    'snt-per-class-recall',
    models,
    period,
    (modelId, p) => svc.fetchPerClassRecall(modelId, p, threshold),
  )
