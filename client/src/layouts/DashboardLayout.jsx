import { ChevronDown, LogOut } from 'lucide-react'
import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/layout/Sidebar'
import useAuth from '../hooks/useAuth'

function DashboardLayout({ title, items }) {
  const { user, logout, logoutError } = useAuth()
  const [profileOpen, setProfileOpen] = useState(false)

  return (
    <div className="dashboard-shell">
      <Sidebar title={title} items={items} />
      <div className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <span className="dashboard-header-title d-block">{title} workspace</span>
            {user && <span className="small text-secondary">Welcome, {user.name}! · Role: {user.role}</span>}
          </div>
          {user && (
            <div className="position-relative">
              <button
                aria-expanded={profileOpen}
                className="btn btn-outline-secondary btn-sm icon-button"
                onClick={() => setProfileOpen((open) => !open)}
                type="button"
              >
                <span className="d-none d-md-inline">{user.name}</span>
                <ChevronDown size={16} aria-hidden="true" />
              </button>
              {profileOpen && (
                <div className="dropdown-menu dropdown-menu-end show profile-dropdown">
                  <div className="px-3 py-2">
                    <div className="fw-semibold">Welcome, {user.name}!</div>
                    <div className="small text-secondary">{user.email}</div>
                    <div className="small">Role: {user.role}</div>
                  </div>
                  <div className="dropdown-divider" />
                  <button className="dropdown-item d-flex align-items-center gap-2" onClick={logout} type="button">
                    <LogOut size={16} aria-hidden="true" />
                    Log out
                  </button>
                </div>
              )}
            </div>
          )}
        </header>
        {logoutError && (
          <div className="alert alert-warning rounded-0 mb-0" role="alert">
            {logoutError}
          </div>
        )}
        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default DashboardLayout
