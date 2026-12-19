'use client'

import { memo } from 'react'
import { HistoryPoint } from '@/types/robot'
import { MetricChart } from './MetricChart'

/** Memory usage (%) over time. */
export const MemoryChart = memo(function MemoryChart({ data }: { data: HistoryPoint[] }) {
  return (
    <MetricChart
      title="Memory (%)"
      dataKey="memoryUsage"
      data={data}
      stroke="#eb2f96"
      unit="%"
      domain={[0, 100]}
    />
  )
})
