'use client'

import { useEffect, useState } from 'react'
import { useWebSocket } from './useWebSocket'
import { Robot } from '../types/robot'

const OFFLINE_TIMEOUT_MS = 5000

interface RobotUpdateMessage {
  type: 'robot-update'
  data: Robot
}

interface RobotOfflineMessage {
  type: 'robot-offline'
  data: { robotId: string }
}

type RobotMessage = RobotUpdateMessage | RobotOfflineMessage

export function useRobots(url: string) {
  const { isConnected, lastMessage } = useWebSocket(url)
  const [robots, setRobots] = useState<Record<string, Robot>>({})

  useEffect(() => {
    if (!lastMessage) return
    try {
      const msg = JSON.parse(lastMessage) as RobotMessage
      if (msg.type === 'robot-update' && msg.data?.robotId) {
        const data = msg.data
        setRobots((prev) => ({
          ...prev,
          [data.robotId]: {
            ...data,
            status: 'online',
            lastSeen: new Date().toISOString(),
          },
        }))
      } else if (msg.type === 'robot-offline' && msg.data?.robotId) {
        const { robotId } = msg.data
        setRobots((prev) =>
          prev[robotId]
            ? { ...prev, [robotId]: { ...prev[robotId], status: 'offline' } }
            : prev
        )
      }
    } catch (error) {
      console.error('Failed to parse robot message:', error)
    }
  }, [lastMessage])

  // Fallback: mark robots offline if no update within the timeout window
  useEffect(() => {
    const interval = setInterval(() => {
      setRobots((prev) => {
        const now = Date.now()
        let changed = false
        const next = { ...prev }
        for (const id of Object.keys(next)) {
          const robot = next[id]
          if (
            robot.status === 'online' &&
            robot.lastSeen &&
            now - new Date(robot.lastSeen).getTime() > OFFLINE_TIMEOUT_MS
          ) {
            next[id] = { ...robot, status: 'offline' }
            changed = true
          }
        }
        return changed ? next : prev
      })
    }, 2000)
    return () => clearInterval(interval)
  }, [])

  return {
    isConnected,
    robots: Object.values(robots).sort((a, b) => a.robotId.localeCompare(b.robotId)),
  }
}