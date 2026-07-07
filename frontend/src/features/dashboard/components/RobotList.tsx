'use client'

/**
 * Q2 Main Dashboard View
 * - Connects to the WebSocket stream via `useRobots` for live status updates.
 * - Displays robot ID, online/offline status, battery level, WiFi signal,
 *   temperature, and memory usage for each robot.
 * - Auto-refreshes the table in real time as robots report telemetry.
 *
 * Q2 Alert system
 * - Triggers Ant Design notifications via `useAlerts` when a robot has a low battery.
 * - Clicking a row navigates to the robot detail page (`/robots/detail?robotId=...`).
 */
import { Table, Tag, Space } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useRobots } from '../../../hooks/useRobots'
import { useAlerts } from '../../../hooks/useAlerts'
import { Robot } from '../../../types/robot'
import { CheckCircleTwoTone, CloseCircleOutlined } from '@ant-design/icons'
import { BatteryCell } from '../../../components/batteryCell'
import { WifiSignal } from '../../../components/wifiSignal'
import { useRouter } from 'next/navigation'
import { LABEL, ROBOT_STATUS, TAG_COLOR, WS_PATH } from '../../../lib/constants'

const columns: ColumnsType<Robot> = [
  {
    title: 'Robot ID',
    dataIndex: 'robotId',
    key: 'robotId',
    render: (id: string) => <strong>{id}</strong>,
  },
  {
    title: 'Status',
    dataIndex: 'status',
    key: 'status',
    filters: [
      { text: LABEL.ONLINE, value: ROBOT_STATUS.ONLINE },
      { text: LABEL.OFFLINE, value: ROBOT_STATUS.OFFLINE },
    ],
    onFilter: (value, record) => record.status === value,
    render: (status: Robot['status']) =>
      status === ROBOT_STATUS.ONLINE ? (
        <Tag color={TAG_COLOR.SUCCESS}>🟢 {LABEL.ONLINE}</Tag>
      ) : (
        <Tag color={TAG_COLOR.ERROR}>🔴 {LABEL.OFFLINE}</Tag>
      ),
  },
  {
    title: 'Battery',
    dataIndex: 'batteryPercentage',
    key: 'batteryPercentage',
    width: 200,
    render: (value: number, record) => (
      <BatteryCell percentage={value} isCharging={record.isCharging} />
    ),
  },
  {
    title: 'WiFi (dBm)',
    dataIndex: 'wifiSignalStrength',
    key: 'wifiSignalStrength',
    render: (value: number) => (
      <>
        <span>{value} </span>
        <WifiSignal dBm={value} />
      </>
    ),
  },
  {
    title: 'Temp (°C)',
    dataIndex: 'temperature',
    key: 'temperature',
  },
  {
    title: 'Memory',
    dataIndex: 'memoryUsage',
    key: 'memoryUsage',
    render: (value: number) => `${value}%`,
  },
]

export default function RobotList() {
  const { isConnected, robots } = useRobots(`${process.env.WEBSOCKET_URL}${WS_PATH.DASHBOARD}`)
  const alertContextHolder = useAlerts(robots)
  const onlineCount = robots.filter((r) => r.status === ROBOT_STATUS.ONLINE).length
  const router = useRouter()

  return (
    <div>
      {alertContextHolder}
      <Space size="large" style={{ marginBottom: 16 }}>
        <span>
          {isConnected
            ? <CheckCircleTwoTone twoToneColor="#52c41a" />
            : <CloseCircleOutlined style={{ color: '#ff4d4f' }} />}
          &nbsp;{isConnected ? LABEL.CONNECTED : LABEL.DISCONNECTED}
        </span>
        <span>
          {onlineCount} / {robots.length} online
        </span>
      </Space>
      <Table
        rowKey="robotId"
        columns={columns}
        dataSource={robots}
        pagination={false}
        loading={!isConnected}
        locale={{ emptyText: <span style={{ color: '#1f1f1f' }}>Waiting for robots to report status...</span> }}
        onRow={(record) => ({
          onClick: () => router.push(`/robots/detail?robotId=${encodeURIComponent(record.robotId)}`),
          style: { cursor: 'pointer' },
        })}
      />
    </div>
  )
}
