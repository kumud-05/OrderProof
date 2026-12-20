import { Link } from 'react-router-dom'
import { ClipboardCheck } from 'lucide-react'

function Navbar() {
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
          <Link className="btn btn-link text-decoration-none" to="/login">
            Login
          </Link>
          <Link className="btn btn-primary" to="/register">
            Get started
          </Link>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
