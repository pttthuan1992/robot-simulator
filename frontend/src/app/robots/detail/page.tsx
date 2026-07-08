import { Suspense } from 'react'
import RobotDetail from '../../../features/robot-detail'

export default function Page() {
  return (
    <Suspense fallback={null}>
      <RobotDetail />
    </Suspense>
  )
}
