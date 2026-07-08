'use client'

import { memo } from 'react'
import { HistoryPoint } from '@/types/robot'
import { MetricChart } from './MetricChart'

/** Temperature (C) over time. */
export const TemperatureChart = memo(function TemperatureChart({ data }: { data: HistoryPoint[] }) {
  return (
    <MetricChart
      title="Temperature (C)"
      dataKey="temperature"
      data={data}
      stroke="#fa8c16"
      unit=" C"
    />
  )
})
