import { LogOut } from 'lucide-react'
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/layout/Sidebar'

function DashboardLayout({ title, items }) {
  return (
    <div className="dashboard-shell">
      <Sidebar title={title} items={items} />
      <div className="dashboard-main">
        <header className="dashboard-header">
          <span className="dashboard-header-title">{title} workspace</span>
          <button className="btn btn-outline-secondary btn-sm icon-button" type="button">
            <LogOut size={16} aria-hidden="true" />
            Log out
          </button>
        </header>
        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default DashboardLayout
