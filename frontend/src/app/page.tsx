'use client'

import { Layout, Typography } from 'antd'
import RobotList from '../features/dashboard'

const { Header, Content } = Layout
const { Title } = Typography

export default function Dashboard() {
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
        <RobotList />
      </Content>
    </Layout>
  )
}