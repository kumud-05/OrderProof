import { Link } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader'

function LoginPage() {
  return (
    <div className="auth-page">
      <section className="auth-card">
        <PageHeader
          title="Welcome back"
          description="Sign in to continue to your OrderProof workspace."
        />
        <form>
          <div className="mb-3">
            <label className="form-label" htmlFor="login-email">
              Email address
            </label>
            <input
              autoComplete="email"
              className="form-control"
              id="login-email"
              name="email"
              placeholder="you@company.com"
              required
              type="email"
            />
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="login-password">
              Password
            </label>
            <input
              autoComplete="current-password"
              className="form-control"
              id="login-password"
              name="password"
              required
              type="password"
            />
          </div>
          <button className="btn btn-primary w-100" type="submit">
            Login
          </button>
        </form>
        <p className="mt-3 mb-0 text-center small text-secondary">
          New to OrderProof? <Link to="/register">Create an account</Link>
        </p>
      </section>
    </div>
  )
}

export default LoginPage
