import { ClipboardList, LayoutDashboard, Stamp } from 'lucide-react'
import DashboardLayout from './DashboardLayout'

const items = [
  { label: 'Dashboard', to: '/customer/dashboard', icon: LayoutDashboard },
  { label: 'Orders', to: '/customer/orders', icon: ClipboardList },
  { label: 'Approvals', to: '/customer/approvals', icon: Stamp },
]

function CustomerLayout() {
  return <DashboardLayout title="Customer" items={items} />
}

export default CustomerLayout
