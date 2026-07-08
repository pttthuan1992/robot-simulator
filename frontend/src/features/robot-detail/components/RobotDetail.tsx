'use client'

/**
 * Q3 Detail page component for a single robot.
 * - Reads `robotId` from the URL query parameter (`/robots/detail?robotId=...`).
 * - Display the robot's status, indicating whether it is online or offline.
 * - Display charts showing 6 hours of historical data for all metrics.
 * - Subscribes to the WebSocket stream to append live updates in real time.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button, Card, Col, Row, Space, Spin, Tag, Typography } from 'antd'
import dayjs from 'dayjs'
import { useWebSocket } from '../../../hooks/useWebSocket'
import { HistoryPoint, HistoryResponse, Robot, Status } from '../../../types/robot'
import { MetricChart } from './MetricChart'
import { DATE_FORMAT, LABEL, ROBOT_STATUS, TAG_COLOR, TEXT_TYPE, WS_PATH } from '../../../lib/constants'

const { Title, Text } = Typography

const HISTORY_HOURS = 6
const HISTORY_WINDOW_MS = HISTORY_HOURS * 60 * 60 * 1000

interface RobotUpdateMessage {
  type: 'robot-update'
  data: Robot
}

interface RobotOfflineMessage {
  type: 'robot-offline'
  data: { robotId: string }
}

type RobotMessage = RobotUpdateMessage | RobotOfflineMessage

function trimToWindow(points: HistoryPoint[]) {
  const minTimestamp = Date.now() - HISTORY_WINDOW_MS
  return points.filter((point) => new Date(point.timestamp).getTime() >= minTimestamp)
}

export default function RobotDetail() {
  const searchParams = useSearchParams()
  const robotId = searchParams.get('robotId')

  const [isLoadingHistory, setIsLoadingHistory] = useState(true)
  const [status, setStatus] = useState<Status>(ROBOT_STATUS.OFFLINE)
  const [points, setPoints] = useState<HistoryPoint[]>([])

  const handleMessage = useCallback((raw: string) => {
    try {
      const msg = JSON.parse(raw) as RobotMessage

      if (msg.type === 'robot-update' && msg.data?.robotId === robotId) {
        setStatus(ROBOT_STATUS.ONLINE)
        setPoints((prev) => trimToWindow([...prev, msg.data]))
      }

      if (msg.type === 'robot-offline' && msg.data?.robotId === robotId) {
        setStatus(ROBOT_STATUS.OFFLINE)
      }
    } catch (error) {
      console.error('Failed to parse robot message:', error)
    }
  }, [robotId])

  const { isConnected } = useWebSocket(`${process.env.WEBSOCKET_URL}${WS_PATH.DASHBOARD}`, handleMessage)

  useEffect(() => {
    let ignore = false

    async function loadHistory() {
      if (!robotId) return
      setIsLoadingHistory(true)
      try {
        const res = await fetch(
          `${process.env.API_BASE_URL}/robots/${encodeURIComponent(robotId)}/history?hours=${HISTORY_HOURS}`
        )
        if (!res.ok) {
          throw new Error(`Failed to load history (${res.status})`)
        }
        const json = (await res.json()) as HistoryResponse

        if (ignore) return

        setStatus(json.status)
        setPoints(trimToWindow(json.points))
      } catch (error) {
        console.error('Failed to load robot history:', error)
      } finally {
        if (!ignore) setIsLoadingHistory(false)
      }
    }

    loadHistory()
    return () => { ignore = true }
  }, [robotId])

  const latest = useMemo(() => points[points.length - 1], [points])

  return (
    <Space
      direction="vertical"
      size="large"
      style={{ width: '100%', maxWidth: '100%', padding: 16, boxSizing: 'border-box'}}
    >
      {/* Header — always accessible, never covered by the loading overlay */}
      <Space style={{ width: '100%', justifyContent: 'space-between' }} wrap>
        <Space direction="vertical" size={4}>
          <Button color="primary" variant="solid" href="/">{LABEL.BACK_TO_DASHBOARD}</Button>
          <Title level={3} style={{ margin: 0, color: '#ffffff' }}>Robot {robotId}</Title>
          <Space>
            <Text style={{ color: '#d9d9d9' }}>{LABEL.STATUS}:</Text>
            <Tag color={status === ROBOT_STATUS.ONLINE ? TAG_COLOR.SUCCESS : TAG_COLOR.ERROR}>
              {status === ROBOT_STATUS.ONLINE ? LABEL.ONLINE : LABEL.OFFLINE}
            </Tag>
            <Text type={isConnected ? TEXT_TYPE.SUCCESS : TEXT_TYPE.DANGER} style={{ color: isConnected ? '#52c41a' : '#ff4d4f' }}>
              Stream {isConnected ? LABEL.CONNECTED : LABEL.DISCONNECTED}
            </Text>
          </Space>
          <Text type="secondary" style={{ color: '#a6a6a6' }}>
            Showing last {HISTORY_HOURS} hours. Total points: {points.length}
          </Text>
        </Space>
      </Space>

      {/* Data area — spinner only covers this section */}
      <Spin spinning={isLoadingHistory} size="large" wrapperClassName="loading-spinner">
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
        {latest ? (
          <Card size="small" title="Latest Telemetry">
            <Space wrap size="large">
              <Text>Battery: {latest.batteryPercentage}%</Text>
              <Text>WiFi: {latest.wifiSignalStrength} dBm</Text>
              <Text>Charging: {latest.isCharging ? 'Yes' : 'No'}</Text>
              <Text>Temp: {latest.temperature} C</Text>
              <Text>Memory: {latest.memoryUsage}%</Text>
              <Text>Updated: {dayjs(latest.timestamp).format(DATE_FORMAT.DATETIME)}</Text>
            </Space>
          </Card>
        ) : null}

        <Row gutter={[16, 16]}>
          <Col xs={24} lg={12}>
            <MetricChart
              title="Battery (%)"
              dataKey="batteryPercentage"
              data={points}
              stroke="#52c41a"
              unit="%"
              domain={[0, 100]}
              chartType="area"
            />
          </Col>
          <Col xs={24} lg={12}>
            <MetricChart
              title="WiFi (dBm)"
              dataKey="wifiSignalStrength"
              data={points}
              stroke="#1677ff"
              unit=" dBm"
              domain={[-100, 0]}
            />
          </Col>
          <Col xs={24} lg={12}>
            <MetricChart
              title="Temperature (C)"
              dataKey="temperature"
              data={points}
              stroke="#fa8c16"
              unit=" C"
            />
          </Col>
          <Col xs={24} lg={12}>
            <MetricChart
              title="Memory (%)"
              dataKey="memoryUsage"
              data={points}
              stroke="#eb2f96"
              unit="%"
              domain={[0, 100]}
            />
          </Col>
          <Col xs={24}>
            <MetricChart
              title="Charging State (1 = charging)"
              dataKey="isCharging"
              data={points.map((point) => ({
                ...point,
                isCharging: point.isCharging ? 1 : 0,
              })) as unknown as HistoryPoint[]}
              stroke="#722ed1"
              domain={[0, 1]}
            />
          </Col>
        </Row>
        </Space>
      </Spin>
    </Space>
  )
}
