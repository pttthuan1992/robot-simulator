'use client'

/**
 * Displays a circular battery indicator for a robot.
 * - Color-codes the ring green (>50%), amber (>20%), or red (≤20%).
 * - Shows a lightning-bolt icon when the robot is charging.
 */
import { Progress } from 'antd'

const BATTERY_HIGH_THRESHOLD = 50
const BATTERY_LOW_THRESHOLD = 20
const BATTERY_COLORS = {
  high: '#8fd460',
  medium: '#faad14',
  low: '#ff4d4f',
} as const

export function getBatteryColor(percentage: number): string {
  if (percentage > BATTERY_HIGH_THRESHOLD) return BATTERY_COLORS.high
  if (percentage > BATTERY_LOW_THRESHOLD) return BATTERY_COLORS.medium
  return BATTERY_COLORS.low
}

export function BatteryCell({ percentage, isCharging }: { percentage: number; isCharging: boolean }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      <Progress
        type="circle"
        size={50}
        steps={10}
        percent={percentage}
        format={() => <div>{percentage}%</div>}
        strokeColor={getBatteryColor(percentage)}
        trailColor="#f0f0f0"
        strokeWidth={10}
      />
      {isCharging ? (
        <>
          <span>⚡Charging</span>
          <div className="charging" />
        </>
      ) : null}
    </span>
  )
}
