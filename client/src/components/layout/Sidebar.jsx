import { NavLink } from 'react-router-dom'

function Sidebar({ title, items }) {
  return (
    <aside className="dashboard-sidebar">
      <NavLink className="sidebar-brand" to="/">
        <span className="brand-mark" aria-hidden="true">
          <span className="fw-bold">O</span>
        </span>
        <span className="brand-name">OrderProof</span>
      </NavLink>
      <p className="sidebar-label">{title} workspace</p>
      <nav className="sidebar-navigation" aria-label={`${title} navigation`}>
        {items.map(({ label, to, icon: Icon }) => (
          <NavLink
            className={({ isActive }) =>
              `sidebar-link${isActive ? ' active' : ''}`
            }
            key={to}
            to={to}
            end
          >
            <Icon size={18} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}

export default Sidebar
