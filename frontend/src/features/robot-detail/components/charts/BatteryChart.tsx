'use client'

import { memo } from 'react'
import { HistoryPoint } from '@/types/robot'
import { MetricChart } from './MetricChart'

/** Battery level (%) over time, rendered as a filled area chart. */
export const BatteryChart = memo(function BatteryChart({ data }: { data: HistoryPoint[] }) {
  return (
    <MetricChart
      title="Battery (%)"
      dataKey="batteryPercentage"
      data={data}
      stroke="#52c41a"
      unit="%"
      domain={[0, 100]}
      chartType="area"
    />
  )
})
