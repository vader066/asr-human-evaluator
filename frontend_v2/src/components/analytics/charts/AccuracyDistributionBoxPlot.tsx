import {
  Bar,
  CartesianGrid,
  ComposedChart,
  ErrorBar,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

const MODEL_COLORS = ['#6366f1', '#f59e0b', '#10b981']

interface BoxPlotDataPoint {
  name: string
  base: number | null
  iqr: number | null
  median: number | null
  whiskerLow: number | null
  whiskerHigh: number | null
  outliers: number[]
  mean: number | null
}

interface AccuracyDistributionBoxPlotProps {
  data: BoxPlotDataPoint[]
  isLoading: boolean
  isError: boolean
}

export function AccuracyDistributionBoxPlot({
  data,
  isLoading,
  isError,
}: AccuracyDistributionBoxPlotProps) {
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
      <ComposedChart
        data={data}
        margin={{ top: 20, right: 20, left: 20, bottom: 20 }}
      >
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" />
        <YAxis
          domain={[0, 100]}
          label={{ value: 'Accuracy %', angle: -90, position: 'insideLeft' }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #e5e7eb',
            borderRadius: '10px',
          }}
          formatter={(value) =>
            value !== null ? `${(value as number).toFixed(2)}%` : 'N/A'
          }
        />
        <Legend />

        {/* Base bars (transparent) for positioning */}
        {data.map((_, i) => (
          <Bar
            key={`base-${i}`}
            dataKey="base"
            stackId={`box-${i}`}
            fill="transparent"
            isAnimationActive={false}
          />
        ))}

        {/* IQR bars (colored) with error bars for whiskers */}
        {data.map((item, i) => (
          <Bar
            key={`iqr-${i}`}
            dataKey="iqr"
            stackId={`box-${i}`}
            fill={MODEL_COLORS[i % MODEL_COLORS.length]}
            isAnimationActive={false}
            name={item.name}
          >
            {item.whiskerHigh !== null && item.whiskerLow !== null && (
              <ErrorBar
                dataKey="whiskerHigh"
                width={4}
                strokeWidth={2}
                direction="y"
              />
            )}
          </Bar>
        ))}
      </ComposedChart>
    </ResponsiveContainer>
  )
}
