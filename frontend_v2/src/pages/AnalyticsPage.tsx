import { useQuery } from '@tanstack/react-query'
import { endOfMonth, format, startOfMonth, subMonths } from 'date-fns'
import { useState } from 'react'
import { PeriodSelector } from '../components/analytics/PeriodSelector'
import { ModuleToggle } from '../components/analytics/ModuleToggle'
import { SentimentSection } from '../components/analytics/SentimentSection'
import { TranscriptionSection } from '../components/analytics/TranscriptionSection'
import type { Model, PeriodState } from '#/types/analytics'
import { fetchModels } from '#/services/analyticsService'

type ModuleType = 'transcription' | 'sentiment' | 'both'

export function AnalyticsPage() {
  // Default period: last 3 calendar months
  const today = new Date()
  const defaultPeriod: PeriodState = {
    period_start: format(startOfMonth(subMonths(today, 2)), 'yyyy-MM-dd'),
    period_end: format(endOfMonth(today), 'yyyy-MM-dd'),
    granularity: 'month',
  }

  const [period, setPeriod] = useState<PeriodState>(defaultPeriod)
  const [module, setModule] = useState<ModuleType>('both')

  // Fetch all available models
  const { data: models = [], isLoading: isLoadingModels } = useQuery({
    queryKey: ['models'],
    queryFn: () => fetchModels() as Promise<Model[]>,
    staleTime: 60 * 60 * 1000, // 1 hour
  })

  return (
    <div className="pt-32 px-4 pb-12 bg-[#ffe5d9]/20 sm:px-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[#230c33] mb-4">
            Analytics Dashboard
          </h1>
          <p className="text-[#230c33]/70">
            Monitor ASR and Sentiment model performance across different time
            periods
          </p>
        </div>

        {/* Controls */}
        <div className="space-y-4 mb-8">
          <PeriodSelector value={period} onChange={setPeriod} />
          <ModuleToggle value={module} onChange={setModule} />
        </div>

        {/* Content */}
        {isLoadingModels ? (
          <div className="bg-white rounded-lg border border-[#cdeac0] p-8 text-center">
            <p className="text-[#230c33]/70">Loading models...</p>
          </div>
        ) : models.length === 0 ? (
          <div className="bg-white rounded-lg border border-[#cdeac0] p-8 text-center">
            <p className="text-[#230c33]/70">No models available</p>
          </div>
        ) : (
          <div className="space-y-12">
            {(module === 'transcription' || module === 'both') && (
              <TranscriptionSection models={models} period={period} />
            )}

            {(module === 'sentiment' || module === 'both') && (
              <SentimentSection models={models} period={period} />
            )}
          </div>
        )}
      </div>
    </div>
  )
}
