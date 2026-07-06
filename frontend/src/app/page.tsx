'use client'


import { Layout, Typography, Table, Tag, Space, Badge } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useRobots } from '../hooks/useRobots'
import { Robot } from '../types/robot'
import RobotList from '../components/robotList'

const { Header, Content } = Layout
const { Title } = Typography

const WS_URL = 'ws://localhost:8080/dashboard'

export default function Dashboard() {
  const handleConnect = () => {
    console.log('Connect');
  }
const { isConnected, robots } = useRobots(WS_URL)

  const onlineCount = robots.filter((r) => r.status === 'online').length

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
      render: (value: number, record) =>
        `${value}%${record.isCharging ? ' ⚡' : ''}`,
    },
    {
      title: 'WiFi (dBm)',
      dataIndex: 'wifiSignalStrength',
      key: 'wifiSignalStrength',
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
  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ background: '#001529', padding: '0 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', height: '100%' }}>
          <Title level={2} style={{ color: 'white', margin: 0 }}>
            🤖 Robot Fleet Dashboard
          </Title>
        </div>
      </Header>

      <Content style={{ padding: '24px' }}>
        {/* <h1>Robot Fleet Dashboard</h1> */}
        {/* <Button type="primary" onClick={handleConnect}>Connect</Button> */}
        <RobotList />
      </Content>
    </Layout>
  )
}