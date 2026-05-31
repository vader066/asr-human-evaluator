interface ModelKPICardProps {
  modelName: string
  accuracy: number | null
  evaluationCount: number
  lowestClass?: { sentiment_label: string; recall: number } | null
  isLoading: boolean
  isError: boolean
}

export function ModelKPICard({
  modelName,
  accuracy,
  evaluationCount,
  lowestClass,
  isLoading,
  isError,
}: ModelKPICardProps) {
  if (isLoading) {
    return (
      <div className="bg-white rounded-lg border border-[#cdeac0] p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-32 mb-4"></div>
          <div className="h-10 bg-gray-200 rounded w-24"></div>
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="bg-white rounded-lg border border-red-300 p-6">
        <h3 className="font-semibold text-[#230c33]">{modelName}</h3>
        <p className="text-red-600 text-sm mt-2">Failed to load</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg border border-[#cdeac0] p-6">
      <h3 className="font-semibold text-[#230c33] text-sm">{modelName}</h3>
      <div className="mt-4">
        <p className="text-4xl font-bold text-[#48cae4]">
          {accuracy !== null ? `${accuracy.toFixed(2)}%` : 'N/A'}
        </p>
        <p className="text-xs text-[#230c33]/60 mt-2">
          Based on {evaluationCount} evaluation
          {evaluationCount !== 1 ? 's' : ''}
        </p>
      </div>
      {lowestClass && (
        <div className="mt-4 pt-4 border-t border-[#cdeac0]">
          <p className="text-xs text-[#230c33]/60 mb-2">Lowest performing:</p>
          <div className="inline-block bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-medium">
            {lowestClass.sentiment_label} ({lowestClass.recall.toFixed(2)}%)
          </div>
        </div>
      )}
    </div>
  )
}
