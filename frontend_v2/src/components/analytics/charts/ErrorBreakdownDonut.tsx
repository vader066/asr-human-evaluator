import { Pie, PieChart, ResponsiveContainer, Sector, Tooltip } from 'recharts'

interface ErrorBreakdownDonutProps {
  modelName: string
  data: {
    substitution_ratio: number | null
    deletion_ratio: number | null
    insertion_ratio: number | null
    total_errors: number
  }
  isLoading: boolean
  isError: boolean
}

const COLORS = ['#f7717d', '#eecf6d', '#4ad66d']

export function ErrorBreakdownDonut({
  modelName,
  data,
  isLoading,
  isError,
}: ErrorBreakdownDonutProps) {
  if (isLoading) {
    return (
      <div className="w-full h-80 bg-gray-100 rounded-lg flex items-center justify-center">
        <div className="text-gray-500">Loading chart...</div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="w-full h-80 bg-gray-100 rounded-lg flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-2">Failed to load data</p>
        </div>
      </div>
    )
  }

  if (
    data.total_errors === 0 ||
    data.substitution_ratio === null ||
    data.deletion_ratio === null ||
    data.insertion_ratio === null
  ) {
    return (
      <div className="w-full h-80 bg-gray-100 rounded-lg flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">N/A</p>
          <p className="text-sm text-gray-500">No errors recorded</p>
        </div>
      </div>
    )
  }

  const pieData = [
    { name: 'Substitutions', value: data.substitution_ratio },
    { name: 'Deletions', value: data.deletion_ratio },
    { name: 'Insertions', value: data.insertion_ratio },
  ]

  return (
    <div>
      <h3 className="font-semibold text-[#230c33] mb-4">{modelName}</h3>
      <ResponsiveContainer width="100%" height={250}>
        <PieChart>
          <Pie
            data={pieData}
            cx="50%"
            cy="50%"
            innerRadius={70}
            outerRadius={100}
            paddingAngle={5}
            dataKey="value"
            label={({ name, value }) => `${name}: ${value.toFixed(1)}%`}
            shape={(props) => {
              const { index, ...rest } = props
              return (
                <Sector {...rest} fill={COLORS[index]} cornerRadius={9999} />
              )
            }}
          >
            <Tooltip
              formatter={(value) => `${(value as number).toFixed(2)}%`}
              contentStyle={{
                fontSize: '16px',
                borderRadius: '8px',
                borderColor: '#cdeac0',
                backgroundColor: '#f9f9f9',
              }}
            />
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}
