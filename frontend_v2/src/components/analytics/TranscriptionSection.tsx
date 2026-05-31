import { useMemo } from 'react'
import { AccuracyByDurationChart } from './charts/AccuracyByDurationChart'
import { AccuracyDistributionBoxPlot } from './charts/AccuracyDistributionBoxPlot'
import { AccuracyTrendChart } from './charts/AccuracyTrendChart'
import { ErrorBreakdownDonut } from './charts/ErrorBreakdownDonut'
import { ModelKPICard } from './ModelKPICard'
import type { Model, PeriodState } from '#/types/analytics'
import {
  useAccuracyByDuration,
  useAccuracyDistribution,
  useAccuracyTrend,
  useErrorBreakdown,
  useTranscriptionPeriodAccuracy,
} from '#/hooks/useAnalytics'
import {
  buildBoxPlotData,
  mergeDurationData,
  mergeTrendData,
} from '#/utils/analyticsTransforms'

interface TranscriptionSectionProps {
  models: Model[]
  period: PeriodState
}

export function TranscriptionSection({
  models,
  period,
}: TranscriptionSectionProps) {
  // Fetch all transcription analytics
  const periodAccuracy = useTranscriptionPeriodAccuracy(models, period)
  const trendData = useAccuracyTrend(models, period)
  const durationData = useAccuracyByDuration(models, period)
  const errorData = useErrorBreakdown(models, period)
  const distributionData = useAccuracyDistribution(models, period)

  // Transform data for charts
  const mergedTrendData = useMemo(
    () =>
      trendData.data && Object.keys(trendData.data).length > 0
        ? mergeTrendData(trendData.data, models)
        : [],
    [trendData.data, models],
  )

  const mergedDurationData = useMemo(
    () =>
      durationData.data && Object.keys(durationData.data).length > 0
        ? mergeDurationData(durationData.data, models)
        : [],
    [durationData.data, models],
  )

  const mergedBoxPlotData = useMemo(
    () =>
      distributionData.data && Object.keys(distributionData.data).length > 0
        ? buildBoxPlotData(distributionData.data, models)
        : [],
    [distributionData.data, models],
  )

  return (
    <section className="space-y-8">
      <h2 className="text-2xl font-bold text-[#230c33]">
        Transcription Analytics
      </h2>

      {/* T1 - KPI Cards */}
      <div>
        <h3 className="font-semibold text-[#230c33] mb-4">Period Accuracy</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {models.map((model) => (
            <ModelKPICard
              key={model.id}
              modelName={model.name}
              accuracy={periodAccuracy.data[model.id]?.period_accuracy ?? null}
              evaluationCount={
                periodAccuracy.data[model.id]?.evaluation_count ?? 0
              }
              isLoading={periodAccuracy.isLoading}
              isError={periodAccuracy.isError}
            />
          ))}
        </div>
      </div>

      {/* T2 - Accuracy Trend */}
      <div className="bg-white rounded-lg border border-[#cdeac0] p-6">
        <h3 className="font-semibold text-[#230c33] mb-4">Accuracy Trend</h3>
        <AccuracyTrendChart
          data={mergedTrendData}
          models={models}
          isLoading={trendData.isLoading}
          isError={trendData.isError}
        />
      </div>

      {/* T3 - Accuracy by Duration */}
      <div className="bg-white rounded-lg border border-[#cdeac0] p-6">
        <h3 className="font-semibold text-[#230c33] mb-4">
          Accuracy by Duration
        </h3>
        <AccuracyByDurationChart
          data={mergedDurationData}
          models={models}
          isLoading={durationData.isLoading}
          isError={durationData.isError}
        />
      </div>

      {/* T4 - Error Breakdown */}
      <div className="bg-white rounded-lg border border-[#cdeac0] p-6">
        <h3 className="font-semibold text-[#230c33] mb-4">Error Breakdown</h3>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {models.map((model) => (
            <ErrorBreakdownDonut
              key={model.id}
              modelName={model.name}
              data={
                errorData.data[model.id] || {
                  substitution_ratio: null,
                  deletion_ratio: null,
                  insertion_ratio: null,
                  total_errors: 0,
                }
              }
              isLoading={errorData.isLoading}
              isError={errorData.isError}
            />
          ))}
        </div>
      </div>

      {/* T5 - Accuracy Distribution */}
      <div className="bg-white rounded-lg border border-[#cdeac0] p-6">
        <h3 className="font-semibold text-[#230c33] mb-4">
          Accuracy Distribution
        </h3>
        <AccuracyDistributionBoxPlot
          data={mergedBoxPlotData}
          isLoading={distributionData.isLoading}
          isError={distributionData.isError}
        />
      </div>
    </section>
  )
}
