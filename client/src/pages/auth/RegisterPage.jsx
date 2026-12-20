import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader'
import useAuth from '../../hooks/useAuth'
import { getApiErrorMessage, getDashboardPath } from '../../utils/auth'

function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    const formData = new FormData(event.currentTarget)
    try {
      const user = await register({
        name: formData.get('name'),
        email: formData.get('email'),
        password: formData.get('password'),
      })
      navigate(getDashboardPath(user.role), { replace: true })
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
          title="Create your account"
          description="Set up your details to get started with OrderProof."
        />
        <form onSubmit={handleSubmit}>
          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}
          <div className="mb-3">
            <label className="form-label" htmlFor="register-name">
              Full name
            </label>
            <input
              autoComplete="name"
              className="form-control"
              id="register-name"
              maxLength={80}
              minLength={2}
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
              minLength={8}
              name="password"
              required
              type="password"
            />
          </div>
          <button className="btn btn-primary w-100" disabled={isSubmitting} type="submit">
            {isSubmitting ? 'Creating account…' : 'Register'}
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
