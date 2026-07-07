'use client'

/**
 * Renders a 4-bar WiFi signal strength icon based on a dBm value.
 * - 4 bars (green)  : > -50 dBm  (strong)
 * - 3 bars (amber)  : > -70 dBm  (medium)
 * - 2 bars (red)    : > -80 dBm  (weak)
 * - 1 bar  (red)    : ≤ -80 dBm  (very weak)
 */
const WIFI_STRONG_THRESHOLD = -50
const WIFI_MEDIUM_THRESHOLD = -70
const WIFI_WEAK_THRESHOLD = -80

const TOTAL_BARS = 4

type SignalLevel = { activeBars: number; color: string }

function getSignalLevel(dBm: number): SignalLevel {
  if (dBm > WIFI_STRONG_THRESHOLD) return { activeBars: 4, color: '#52c41a' }
  if (dBm > WIFI_MEDIUM_THRESHOLD) return { activeBars: 3, color: '#faad14' }
  if (dBm > WIFI_WEAK_THRESHOLD) return { activeBars: 2, color: '#f5222f' }
  return { activeBars: 1, color: '#f5222f' }
}

export function WifiSignal({ dBm }: { dBm: number }) {
  const { activeBars, color } = getSignalLevel(dBm)

  return (
    <span
      style={{ display: 'inline-flex', alignItems: 'flex-end', gap: 2, height: 20 }}
      title={`${dBm} dBm`}
    >
      {Array.from({ length: TOTAL_BARS }, (_, index) => {
        const isActive = index < activeBars
        return (
          <span
            key={index}
            style={{
              width: 4,
              height: `${25 * (index + 1)}%`,
              backgroundColor: isActive ? color : '#d5d5d5',
              borderRadius: 1,
            }}
          />
        )
      })}
    </span>
  )
}
