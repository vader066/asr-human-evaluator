import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Model } from '#/types/analytics'

const MODEL_COLORS = ['#6366f1', '#f59e0b', '#10b981']

interface SentimentTrendChartProps {
  data: object[]
  models: Model[]
  isLoading: boolean
  isError: boolean
}

export function SentimentTrendChart({
  data,
  models,
  isLoading,
  isError,
}: SentimentTrendChartProps) {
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
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="bucket" />
        <YAxis domain={[0, 100]} />
        <Tooltip
          contentStyle={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #e5e7eb',
            borderRadius: '10px',
          }}
          formatter={(value) =>
            value ? `${(value as number).toFixed(2)}%` : 'N/A'
          }
        />
        <Legend />
        {models.map((model, i) => (
          <Line
            key={model.id}
            dataKey={model.name}
            stroke={MODEL_COLORS[i % MODEL_COLORS.length]}
            connectNulls
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}
