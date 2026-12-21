import { Link } from 'react-router-dom'
import { ClipboardCheck } from 'lucide-react'
import useAuth from '../../hooks/useAuth'
import { getDashboardPath } from '../../utils/auth'

function Navbar() {
  const { user, logout, logoutError, isLoading } = useAuth()

  return (
    <nav className="navbar public-navbar">
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center gap-2" to="/">
          <span className="brand-mark" aria-hidden="true">
            <ClipboardCheck size={21} />
          </span>
          <span className="brand-name">OrderProof</span>
        </Link>
        <div className="d-flex align-items-center gap-2">
          {!isLoading && user ? (
            <>
              <Link
                className="btn btn-link text-decoration-none"
                to={getDashboardPath(user.role)}
              >
                My workspace
              </Link>
              <button className="btn btn-outline-secondary" onClick={logout} type="button">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link className="btn btn-link text-decoration-none" to="/login">
                Login
              </Link>
              <Link className="btn btn-primary" to="/register">
                Get started
              </Link>
            </>
          )}
        </div>
        {logoutError && (
          <div className="container">
            <div className="alert alert-warning py-2 my-2" role="alert">{logoutError}</div>
          </div>
        )}
      </div>
    </nav>
  )
}

export default Navbar
