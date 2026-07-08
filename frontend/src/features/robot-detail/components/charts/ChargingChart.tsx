'use client'

import { memo, useMemo } from 'react'
import { HistoryPoint } from '@/types/robot'
import { MetricChart } from './MetricChart'

/** Charging state over time, plotted as 1 (charging) / 0 (not charging). */
export const ChargingChart = memo(function ChargingChart({ data }: { data: HistoryPoint[] }) {
  const chartData = useMemo(
    () =>
      data.map((point) => ({
        ...point,
        isCharging: point.isCharging ? 1 : 0,
      })) as unknown as HistoryPoint[],
    [data]
  )

  return (
    <MetricChart
      title="Charging State (1 = charging)"
      dataKey="isCharging"
      data={chartData}
      stroke="#722ed1"
      domain={[0, 1]}
    />
  )
})
