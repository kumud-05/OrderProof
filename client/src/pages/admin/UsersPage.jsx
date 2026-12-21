import { useCallback, useEffect, useState } from 'react'
import api from '../../services/api'
import PageHeader from '../../components/common/PageHeader'
import LoadingSpinner from '../../components/ui/LoadingSpinner'

const initialStaff = { name: '', email: '', password: '' }

function UsersPage() {
  const [users, setUsers] = useState([])
  const [values, setValues] = useState(initialStaff)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadUsers = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/users')
      setUsers(data.users)
      setError('')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load user accounts.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(loadUsers, 0)
    return () => window.clearTimeout(timer)
  }, [loadUsers])

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    setSubmitting(true)
    try {
      const { data } = await api.post('/auth/staff', values)
      setSuccess(`${data.user.name} was added as Staff.`)
      setValues(initialStaff)
      await loadUsers()
    } catch (requestError) {
      const response = requestError.response?.data
      setError(
        response?.errors?.map(({ field, message }) => `${field}: ${message}`).join(' ') ||
          response?.message ||
          'Could not create the Staff account.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const updateField = (event) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }

  return (
    <>
      <PageHeader
        title="User management"
        description="Review account roles and add Staff accounts to your workspace."
      />
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {success && <div className="alert alert-success" role="status">{success}</div>}

      <section className="content-card mb-4">
        <h2 className="h5">Add Staff account</h2>
        <p className="small text-secondary">
          New accounts created here receive the Staff role. Role assignment is enforced by the server.
        </p>
        <form className="row g-3" onSubmit={submit}>
          <div className="col-md-4">
            <label className="form-label" htmlFor="staff-name">Name</label>
            <input
              autoComplete="name"
              className="form-control"
              id="staff-name"
              maxLength={80}
              minLength={2}
              name="name"
              onChange={updateField}
              required
              value={values.name}
            />
          </div>
          <div className="col-md-4">
            <label className="form-label" htmlFor="staff-email">Email</label>
            <input
              autoComplete="email"
              className="form-control"
              id="staff-email"
              name="email"
              onChange={updateField}
              required
              type="email"
              value={values.email}
            />
          </div>
          <div className="col-md-4">
            <label className="form-label" htmlFor="staff-password">Temporary password</label>
            <input
              autoComplete="new-password"
              className="form-control"
              id="staff-password"
              minLength={8}
              name="password"
              onChange={updateField}
              required
              type="password"
              value={values.password}
            />
          </div>
          <div className="col-12">
            <button className="btn btn-primary" disabled={submitting} type="submit">
              {submitting ? 'Creating account…' : 'Create Staff account'}
            </button>
          </div>
        </form>
      </section>

      <section className="content-card">
        <h2 className="h5 mb-3">Accounts</h2>
        {loading ? (
          <LoadingSpinner label="Loading accounts" />
        ) : users.length === 0 ? (
          <p className="text-secondary mb-0">No user accounts were found.</p>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td><span className="badge text-bg-light border">{user.role}</span></td>
                    <td>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}

export default UsersPage
