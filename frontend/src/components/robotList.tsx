'use client'

import { Table, Tag, Space, Badge } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useRobots } from '../hooks/useRobots'
import { useAlerts } from '../hooks/useAlerts'
import { Robot } from '../types/robot'
import { CheckCircleTwoTone, CloseCircleOutlined } from '@ant-design/icons'
import { BatteryCell } from './batteryCell'
import { WifiSignal } from './wifiSignal'

// Q2 Main Dashboard View

const WS_URL = 'ws://localhost:8080/dashboard'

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
      { text: 'Online', value: 'online' },
      { text: 'Offline', value: 'offline' },
    ],
    onFilter: (value, record) => record.status === value,
    render: (status: Robot['status']) =>
      status === 'online' ? (
        <Tag color="success">🟢 Online</Tag>  
      ) : (
        <Tag color="error">🔴 Offline</Tag>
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
    render: (value: number) => (<>
      <span>{value} </span><WifiSignal dBm={value} />
    </>),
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
  const { isConnected, robots } = useRobots(WS_URL)
  const alertContextHolder = useAlerts(robots)
  const onlineCount = robots.filter((r) => r.status === 'online').length

  return (
    <div>
      {alertContextHolder}
      <Space size="large" style={{ marginBottom: 16 }}>
        <span>
            {isConnected 
            ? <CheckCircleTwoTone twoToneColor="#52c41a" /> 
            : <CloseCircleOutlined style={{ color: "#ff4d4f" }} />}
            &nbsp;{isConnected ? 'Connected' : 'Disconnected'}   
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
        locale={{ emptyText: 'Waiting for robots to report status...' }}
      />
    </div>
  )
}