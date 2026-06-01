import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Model, PerClassRecallResponse } from '#/types/analytics'

const MODEL_COLORS = ['#f7717d', '#eecf6d', '#4ad66d']

interface PerClassRecallChartProps {
  data: object[]
  models: Model[]
  threshold: number
  byModel: Record<string, PerClassRecallResponse>
  isLoading: boolean
  isError: boolean
}

export function PerClassRecallChart({
  data,
  models,
  threshold,
  byModel,
  isLoading,
  isError,
}: PerClassRecallChartProps) {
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
        <XAxis dataKey="label" />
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
        <ReferenceLine
          y={threshold}
          stroke="#ef4444"
          strokeDasharray="4 4"
          label={{ value: `Threshold (${threshold}%)`, position: 'right' }}
        />
        {models.map((model, modelIndex) => (
          <Bar
            key={model.id}
            dataKey={model.name}
            radius={[15, 15, 0, 0]}
            fill={MODEL_COLORS[modelIndex % MODEL_COLORS.length]}
          >
            {data.map((entry: any, index: number) => {
              const modelData = byModel[model.id]?.data.find(
                (d) => d.sentiment_label === entry.label,
              )
              const color = modelData?.below_threshold ? '#ef4444' : '#22c55e'
              return <Cell key={`cell-${index}`} fill={color} />
            })}
          </Bar>
        ))}
      </BarChart>
    </ResponsiveContainer>
  )
}
