'use client'

/**
 * MetricChart.tsx
 *
 * A reusable, performance-optimised time-series chart card for robot telemetry.
 * Supports both a `LineChart` (default) and an `AreaChart` variant.
 *
 * Performance notes:
 * - Data is automatically downsampled to `MAX_CHART_POINTS` before rendering so
 *   that Recharts tooltip lookup stays O(1) regardless of how many raw points the
 *   6-hour window contains.
 * - The component is wrapped in `React.memo` to skip re-renders when the parent
 *   re-renders but the props have not changed (e.g. unrelated WebSocket updates).
 */
import { memo, useMemo } from 'react'
import { Card } from 'antd'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import dayjs from 'dayjs'
import { HistoryPoint } from '@/types/robot'
import { DATE_FORMAT } from '@/lib/constants'


const MAX_CHART_POINTS = 3600

/**
 * Use downsampling techniques to reduce the number of points in the chart to improve performance.
 */
function downsample<T>(data: T[], max: number): T[] {
  if (data.length <= max) return data
  const step = Math.ceil(data.length / max)
  return data.filter((_, i) => (data.length - 1 - i) % step === 0)
}

/**
 * Renders a single robot telemetry metric as a titled card containing a
 * responsive Recharts time-series chart.
 *
 * @param title     - Card heading and tooltip series label (e.g. `"Battery (%)"`)
 * @param dataKey   - Key of {@link HistoryPoint} to plot on the Y-axis.
 * @param data      - Array of history points covering the current time window.
 * @param stroke    - CSS colour string for the line / area stroke and fill.
 * @param unit      - Optional unit suffix appended to tooltip values (e.g. `"%"`, `" dBm"`).
 * @param domain    - Optional explicit `[min, max]` for the Y-axis (e.g. `[0, 100]`).
 * @param chartType - `'line'` (default) renders a `LineChart`; `'area'` renders an `AreaChart` 
 */
export const MetricChart = memo(function MetricChart({
  title,
  dataKey,
  data,
  stroke,
  unit,
  domain,
  chartType = 'line',
}: {
  title: string
  dataKey: keyof HistoryPoint
  data: HistoryPoint[]
  stroke: string
  unit?: string
  domain?: [number, number]
  chartType?: 'line' | 'area'
}) {
  // Use react memo to avoid unnecessary re-rendering
  const chartData = useMemo(() => downsample(data, MAX_CHART_POINTS), [data])

  return (
    <Card title={title} size="small">
      <div style={{ width: '100%', height: 220 }}>
        <ResponsiveContainer>
          {chartType === 'area' ? (
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="timestamp"
                tickFormatter={(value) => dayjs(value).format(DATE_FORMAT.TIME)}
                minTickGap={24}
              />
              <YAxis domain={domain} />
              <Tooltip
                labelFormatter={(value) => dayjs(String(value)).format(DATE_FORMAT.DATETIME)}
                formatter={(value: number) => [`${value}${unit || ''}`, title]}
              />
              <Area
                type="monotone"
                dataKey={String(dataKey)}
                stroke={stroke}
                fill={stroke}
                fillOpacity={0.15}
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </AreaChart>
          ) : (
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="timestamp"
                tickFormatter={(value) => dayjs(value).format(DATE_FORMAT.TIME)}
                minTickGap={24}
              />
              <YAxis domain={domain} />
              <Tooltip
                labelFormatter={(value) => dayjs(String(value)).format(DATE_FORMAT.DATETIME)}
                formatter={(value: number) => [`${value}${unit || ''}`, title]}
              />
              <Line
                type="monotone"
                dataKey={String(dataKey)}
                stroke={stroke}
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </Card>
  )
})
