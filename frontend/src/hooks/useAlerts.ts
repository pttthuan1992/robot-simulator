'use client'

import { useEffect, useRef } from 'react'
import { notification } from 'antd'
import { Robot } from '../types/robot'

const LOW_BATTERY_THRESHOLD = 20
const CRITICAL_DURATION_MS = 5 * 60 * 1000

interface RobotAlertState {
  lowBatteryStartedAt: number | null
  lowBatteryNotified: boolean
  criticalNotified: boolean
}

function createInitialState(): RobotAlertState {
  return {
    lowBatteryStartedAt: null,
    lowBatteryNotified: false,
    criticalNotified: false,
  }
}

/**
 * Monitors robot telemetry and fires Ant Design notifications for battery alerts.
 *
 * - Shows a **warning** notification the first time a robot's battery drops below
 *   20% while not charging.
 * - Shows an **error** notification if the battery remains critically low
 *   for more than 5 minutes without charging.
 * - Automatically dismisses and resets both alerts once the battery recovers
 *   above 20% or charging resumes.
 *
 * @param robots - Live array of robots from `useRobots`.
 * @returns Ant Design notification `contextHolder` — must be rendered in the tree.
 */
export function useAlerts(robots: Robot[]) {
  const [api, contextHolder] = notification.useNotification()
  const alertStates = useRef<Map<string, RobotAlertState>>(new Map())

  useEffect(() => {
    const now = Date.now()

    for (const robot of robots) {
      let state = alertStates.current.get(robot.robotId)
      if (!state) {
        state = createInitialState()
        alertStates.current.set(robot.robotId, state)
      }
      
      // Battery < 20% AND not charging 
      if (robot.batteryPercentage < LOW_BATTERY_THRESHOLD && !robot.isCharging) {
        if (state.lowBatteryStartedAt === null) {
          state.lowBatteryStartedAt = now
        }

        if (!state.lowBatteryNotified) {
          api.warning({
            key: `low-battery-${robot.robotId}`,
            message: 'Low Battery',
            description: `Robot ${robot.robotId} is low battery!`,
            duration: 0,
          })
          state.lowBatteryNotified = true
        }

        if (
          !state.criticalNotified &&
          now - state.lowBatteryStartedAt >= CRITICAL_DURATION_MS
        ) {
          api.error({
            key: `critical-battery-${robot.robotId}`,
            message: 'Critical Battery',
            description: `Robot ${robot.robotId} will be shut down soon!`,
            duration: 0,
          })
          state.criticalNotified = true
        }
      } else if (
        state.lowBatteryStartedAt !== null ||
        state.lowBatteryNotified ||
        state.criticalNotified
      ) {
        // Battery >= 20% OR charging: reset and clear any open alerts.
        alertStates.current.set(robot.robotId, createInitialState())
        api.destroy(`low-battery-${robot.robotId}`)
        api.destroy(`critical-battery-${robot.robotId}`)
      }
    }
  }, [robots, api])

  return contextHolder
}
