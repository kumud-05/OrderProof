import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { NavLink } from 'react-router-dom'

function Sidebar({ title, items }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <aside className="dashboard-sidebar">
      <div className="sidebar-topline">
        <NavLink className="sidebar-brand" to="/">
          <span className="brand-mark" aria-hidden="true">
            <span className="fw-bold">O</span>
          </span>
          <span className="brand-name">OrderProof</span>
        </NavLink>
        <button
          aria-controls={`${title.toLowerCase()}-navigation`}
          aria-expanded={isOpen}
          aria-label={`${isOpen ? 'Hide' : 'Show'} ${title.toLowerCase()} navigation`}
          className="sidebar-toggle"
          onClick={() => setIsOpen((open) => !open)}
          type="button"
        >
          {isOpen ? <ChevronUp size={19} /> : <ChevronDown size={19} />}
        </button>
      </div>
      <p className="sidebar-label">{title} workspace</p>
      <nav
        className={`sidebar-navigation${isOpen ? ' is-open' : ''}`}
        id={`${title.toLowerCase()}-navigation`}
        aria-label={`${title} navigation`}
      >
        {items.map(({ label, to, icon: Icon }) => (
          <NavLink
            className={({ isActive }) =>
              `sidebar-link${isActive ? ' active' : ''}`
            }
            key={to}
            onClick={() => setIsOpen(false)}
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
