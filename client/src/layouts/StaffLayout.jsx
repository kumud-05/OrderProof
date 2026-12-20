import { ClipboardList, LayoutDashboard, Plus } from 'lucide-react'
import DashboardLayout from './DashboardLayout'

const items = [
  { label: 'Dashboard', to: '/staff/dashboard', icon: LayoutDashboard },
  { label: 'Orders', to: '/staff/orders', icon: ClipboardList },
  { label: 'Create order', to: '/staff/orders/create', icon: Plus },
]

function StaffLayout() {
  return <DashboardLayout title="Staff" items={items} />
}

export default StaffLayout
