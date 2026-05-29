import type { Granularity, PeriodState } from '#/types/analytics'

interface PeriodSelectorProps {
  value: PeriodState
  onChange: (period: PeriodState) => void
}

export function PeriodSelector({ value, onChange }: PeriodSelectorProps) {
  const handleStartDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange({
      ...value,
      period_start: e.target.value,
    })
  }

  const handleEndDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange({
      ...value,
      period_end: e.target.value,
    })
  }

  const handleGranularityChange = (
    e: React.ChangeEvent<HTMLSelectElement>,
  ) => {
    onChange({
      ...value,
      granularity: e.target.value as Granularity,
    })
  }

  return (
    <div className="flex flex-col gap-4 bg-white rounded-lg border border-[#b2c9ff] p-4 sm:flex-row sm:items-end">
      <div className="flex flex-col">
        <label className="text-sm font-medium text-[#230c33] mb-1">
          Start Date
        </label>
        <input
          type="date"
          value={value.period_start}
          onChange={handleStartDateChange}
          className="px-3 py-2 rounded border border-[#b2c9ff] focus:outline-none focus:ring-2 focus:ring-[#6366f1]"
        />
      </div>

      <div className="flex flex-col">
        <label className="text-sm font-medium text-[#230c33] mb-1">
          End Date
        </label>
        <input
          type="date"
          value={value.period_end}
          onChange={handleEndDateChange}
          className="px-3 py-2 rounded border border-[#b2c9ff] focus:outline-none focus:ring-2 focus:ring-[#6366f1]"
        />
      </div>

      <div className="flex flex-col">
        <label className="text-sm font-medium text-[#230c33] mb-1">
          Granularity
        </label>
        <select
          value={value.granularity}
          onChange={handleGranularityChange}
          className="px-3 py-2 rounded border border-[#b2c9ff] focus:outline-none focus:ring-2 focus:ring-[#6366f1]"
        >
          <option value="week">Week</option>
          <option value="month">Month</option>
          <option value="quarter">Quarter</option>
        </select>
      </div>
    </div>
  )
}
