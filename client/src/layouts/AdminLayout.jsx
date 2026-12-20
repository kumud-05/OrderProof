import { ClipboardList, LayoutDashboard, ScrollText, Users } from 'lucide-react'
import DashboardLayout from './DashboardLayout'

const items = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Users', to: '/admin/users', icon: Users },
  { label: 'Orders', to: '/admin/orders', icon: ClipboardList },
  { label: 'Audit logs', to: '/admin/audit-logs', icon: ScrollText },
]

function AdminLayout() {
  return <DashboardLayout title="Admin" items={items} />
}

export default AdminLayout
