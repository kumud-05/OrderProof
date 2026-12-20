import { Link } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader'

function RegisterPage() {
  return (
    <div className="auth-page">
      <section className="auth-card">
        <PageHeader
          title="Create your account"
          description="Set up your details to get started with OrderProof."
        />
        <form>
          <div className="mb-3">
            <label className="form-label" htmlFor="register-name">
              Full name
            </label>
            <input
              autoComplete="name"
              className="form-control"
              id="register-name"
              name="name"
              placeholder="Your name"
              required
              type="text"
            />
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="register-email">
              Email address
            </label>
            <input
              autoComplete="email"
              className="form-control"
              id="register-email"
              name="email"
              placeholder="you@company.com"
              required
              type="email"
            />
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="register-password">
              Password
            </label>
            <input
              autoComplete="new-password"
              className="form-control"
              id="register-password"
              name="password"
              required
              type="password"
            />
          </div>
          <button className="btn btn-primary w-100" type="submit">
            Register
          </button>
        </form>
        <p className="mt-3 mb-0 text-center small text-secondary">
          Already registered? <Link to="/login">Login</Link>
        </p>
      </section>
    </div>
  )
}

export default RegisterPage
