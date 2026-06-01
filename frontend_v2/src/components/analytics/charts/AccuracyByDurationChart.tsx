import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Model } from '#/types/analytics'

const MODEL_COLORS = ['#48cae4', '#f49cbb', '#99d98c']

interface AccuracyByDurationChartProps {
  data: object[]
  models: Model[]
  isLoading: boolean
  isError: boolean
}

export function AccuracyByDurationChart({
  data,
  models,
  isLoading,
  isError,
}: AccuracyByDurationChartProps) {
  if (isLoading) {
    return (
      <div className="w-full h-80 bg-gray-100 rounded-lg flex items-center justify-center">
        <div className="text-gray-500">Loading chart...</div>
      </div>
    )
  }

  if (isError || !data || data.length === 0) {
    return (
      <div className="w-full h-80 bg-gray-100 rounded-lg flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-2">Failed to load data</p>
        </div>
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="bucket" />
        <YAxis domain={[0, 100]} />
        <Tooltip
          formatter={(value) =>
            value ? `${(value as number).toFixed(2)}%` : 'N/A'
          }
        />
        <Legend />
        {models.map((model, i) => (
          <Bar
            className="rounded-t-lg"
            key={model.id}
            radius={[15, 15, 0, 0]}
            dataKey={model.name}
            fill={MODEL_COLORS[i % MODEL_COLORS.length]}
            // fill={MODEL_COLORS[i % MODEL_COLORS.length]}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  )
}
