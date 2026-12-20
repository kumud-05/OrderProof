import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader'
import useAuth from '../../hooks/useAuth'
import { getApiErrorMessage, getDashboardPath } from '../../utils/auth'

function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    const formData = new FormData(event.currentTarget)
    try {
      const user = await login({
        email: formData.get('email'),
        password: formData.get('password'),
      })
      const requestedPath = location.state?.from?.pathname
      navigate(
        requestedPath?.startsWith(getDashboardPath(user.role))
          ? requestedPath
          : getDashboardPath(user.role),
        { replace: true },
      )
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-card">
        <PageHeader
          title="Welcome back"
          description="Sign in to continue to your OrderProof workspace."
        />
        <form onSubmit={handleSubmit}>
          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}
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
          <button className="btn btn-primary w-100" disabled={isSubmitting} type="submit">
            {isSubmitting ? 'Signing in…' : 'Login'}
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
