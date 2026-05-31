import type { Granularity, PeriodState } from '#/types/analytics'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select'
import { DatePicker } from '../ui/date-picker'

interface PeriodSelectorProps {
  value: PeriodState
  onChange: (period: PeriodState) => void
}

export function PeriodSelector({ value, onChange }: PeriodSelectorProps) {
  const handleStartDateChange = (date: string) => {
    onChange({
      ...value,
      period_start: date,
    })
  }

  const handleEndDateChange = (date: string) => {
    onChange({
      ...value,
      period_end: date,
    })
  }

  const handleGranularityChange = (granularityValue: string) => {
    onChange({
      ...value,
      granularity: granularityValue as Granularity,
    })
  }

  return (
    <div className="flex flex-col gap-4 bg-white rounded-lg border border-[#cdeac0] p-4 sm:flex-row sm:items-end">
      <div className="flex flex-col">
        <label className="text-sm font-medium text-[#230c33] mb-1">
          Start Date
        </label>
        <DatePicker
          className="border-[#cdeac0]"
          value={value.period_start}
          onChange={handleStartDateChange}
          placeholder="Select start date"
        />
      </div>

      <div className="flex flex-col">
        <label className="text-sm font-medium text-[#230c33] mb-1">
          End Date
        </label>
        <DatePicker
          className="border-[#cdeac0]"
          value={value.period_end}
          onChange={handleEndDateChange}
          placeholder="Select end date"
        />
      </div>

      <div className="flex flex-col">
        <label className="text-sm font-medium text-[#230c33] mb-1">
          Granularity
        </label>
        <Select
          value={value.granularity}
          onValueChange={handleGranularityChange}
        >
          <SelectTrigger className="px-3 py-2 h-[42px] rounded border shadow-none border-[#cdeac0] focus:outline-none focus:ring focus:ring-[#6366f1]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="week">Week</SelectItem>
            <SelectItem value="month">Month</SelectItem>
            <SelectItem value="quarter">Quarter</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
