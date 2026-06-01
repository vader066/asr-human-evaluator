import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { PerClassRecallChart } from './charts/PerClassRecallChart'
import { SentimentTrendChart } from './charts/SentimentTrendChart'
import { ModelKPICard } from './ModelKPICard'
import { InfoIcon } from './InfoIcon'
import type { Model, PeriodState } from '#/types/analytics'
import { ANALYTICS_DESCRIPTIONS } from '#/constants/analyticsDescriptions'
import {
  usePerClassRecall,
  useSentimentPeriodAccuracy,
  useSentimentTrend,
} from '#/hooks/useAnalytics'
import { mergePerClassData } from '#/utils/analyticsTransforms'

interface SentimentSectionProps {
  models: Model[]
  period: PeriodState
}

export function SentimentSection({ models, period }: SentimentSectionProps) {
  const [threshold, setThreshold] = useState(70)

  // Fetch all sentiment analytics
  const periodAccuracy = useSentimentPeriodAccuracy(models, period)
  const trendData = useSentimentTrend(models, period)
  const perClassData = usePerClassRecall(models, period, threshold)

  // Transform data for charts
  const mergedTrendData = useMemo(() => {
    if (!trendData.data || Object.keys(trendData.data).length === 0) return []

    const bucketSet = new Set<string>()
    Object.values(trendData.data).forEach((m) =>
      m.data.forEach((d) => bucketSet.add(d.bucket)),
    )
    const buckets = Array.from(bucketSet).sort()

    return buckets.map((bucket) => {
      const row: Record<string, string | number | null> = {
        bucket: format(new Date(bucket), 'MMM yyyy'),
      }
      models.forEach((model) => {
        const point = trendData.data[model.id]?.data.find(
          (d) => d.bucket === bucket,
        )
        row[model.name] = point?.accuracy ?? null
      })
      return row
    })
  }, [trendData.data, models])

  const mergedPerClassData = useMemo(
    () =>
      perClassData.data && Object.keys(perClassData.data).length > 0
        ? mergePerClassData(perClassData.data, models)
        : [],
    [perClassData.data, models],
  )

  return (
    <section className="space-y-8">
      <h2 className="text-2xl font-bold text-[#230c33]">Sentiment Analytics</h2>

      {/* S1 - KPI Cards */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <h3 className="font-semibold text-[#230c33]">Period Accuracy</h3>
          <InfoIcon
            description={ANALYTICS_DESCRIPTIONS.sentiment.periodAccuracy}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {models.map((model) => (
            <ModelKPICard
              key={model.id}
              modelName={model.name}
              accuracy={periodAccuracy.data[model.id]?.period_accuracy ?? null}
              evaluationCount={
                periodAccuracy.data[model.id]?.evaluation_count ?? 0
              }
              lowestClass={periodAccuracy.data[model.id]?.lowest_class ?? null}
              isLoading={periodAccuracy.isLoading}
              isError={periodAccuracy.isError}
            />
          ))}
        </div>
      </div>

      {/* S2 - Sentiment Trend */}
      <div className="bg-white rounded-lg border border-[#cdeac0] p-6">
        <div className="flex items-center gap-2 mb-4">
          <h3 className="font-semibold text-[#230c33]">Accuracy Trend</h3>
          <InfoIcon
            description={ANALYTICS_DESCRIPTIONS.sentiment.accuracyTrend}
          />
        </div>
        <SentimentTrendChart
          data={mergedTrendData}
          models={models}
          isLoading={trendData.isLoading}
          isError={trendData.isError}
        />
      </div>

      {/* S3 - Per-Class Recall */}
      <div className="bg-white rounded-lg border border-[#cdeac0] p-6">
        <div className="flex flex-col gap-4 mb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-[#230c33]">Per-Class Recall</h3>
            <InfoIcon
              description={ANALYTICS_DESCRIPTIONS.sentiment.perClassRecall}
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-[#230c33]">
              Threshold:
            </label>
            <input
              type="number"
              min="0"
              max="100"
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="w-20 px-2 py-1 rounded border border-[#cdeac0] focus:outline-none focus:ring-2 focus:ring-[#6366f1]"
            />
            <span className="text-sm text-[#230c33]">%</span>
          </div>
        </div>
        <PerClassRecallChart
          data={mergedPerClassData}
          models={models}
          threshold={threshold}
          byModel={perClassData.data}
          isLoading={perClassData.isLoading}
          isError={perClassData.isError}
        />
      </div>
    </section>
  )
}
