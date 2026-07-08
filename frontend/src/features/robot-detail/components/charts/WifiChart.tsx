'use client'

import { memo } from 'react'
import { HistoryPoint } from '@/types/robot'
import { MetricChart } from './MetricChart'

/** WiFi signal strength (dBm) over time. */
export const WifiChart = memo(function WifiChart({ data }: { data: HistoryPoint[] }) {
  return (
    <MetricChart
      title="WiFi (dBm)"
      dataKey="wifiSignalStrength"
      data={data}
      stroke="#1677ff"
      unit=" dBm"
      domain={[-100, 0]}
    />
  )
})
