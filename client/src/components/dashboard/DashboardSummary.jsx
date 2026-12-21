import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../services/api'
import PageHeader from '../common/PageHeader'
import StatusBadge from '../common/StatusBadge'
import LoadingSpinner from '../ui/LoadingSpinner'

function DashboardSummary({ role, description }) {
  const [orders, setOrders] = useState([])
  const [orderCount, setOrderCount] = useState(0)
  const [pendingApprovals, setPendingApprovals] = useState(0)
  const [userCount, setUserCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const requests = [
      api.get('/orders', { params: { page: 1, limit: 5 } }),
    ]
    if (role === 'Customer') requests.push(api.get('/approvals/pending'))
    if (role === 'Admin') requests.push(api.get('/auth/users'))

    Promise.all(requests)
      .then((responses) => {
        if (!active) return
        setOrders(responses[0].data.orders)
        setOrderCount(responses[0].data.pagination.total)
        if (role === 'Customer') {
          setPendingApprovals(responses[1].data.revisions.length)
        }
        if (role === 'Admin') {
          setUserCount(responses[1].data.users.length)
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || 'Could not load dashboard data.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [role])

  const basePath = `/${role.toLowerCase()}/orders`
  const title = role === 'Customer' ? 'Customer dashboard' : `${role} dashboard`

  return (
    <>
      <PageHeader title={title} description={description} />
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {loading ? (
        <section className="content-card mb-4">
          <LoadingSpinner label="Loading dashboard data" />
        </section>
      ) : (
        <>
          <div className="row g-3 mb-4">
            <div className="col-12 col-md-6 col-xl-4">
              <section className="content-card h-100">
                <p className="small text-secondary mb-1">Accessible orders</p>
                <p className="h3 mb-0">{orderCount}</p>
              </section>
            </div>
            {role === 'Customer' && (
              <div className="col-12 col-md-6 col-xl-4">
                <Link className="dashboard-stat-link" to="/customer/approvals">
                  <section className="content-card h-100">
                    <p className="small text-secondary mb-1">Pending approvals</p>
                    <p className="h3 mb-0">{pendingApprovals}</p>
                  </section>
                </Link>
              </div>
            )}
            {role === 'Admin' && (
              <div className="col-12 col-md-6 col-xl-4">
                <Link className="dashboard-stat-link" to="/admin/users">
                  <section className="content-card h-100">
                    <p className="small text-secondary mb-1">Accounts</p>
                    <p className="h3 mb-0">{userCount}</p>
                  </section>
                </Link>
              </div>
            )}
          </div>

          <section className="content-card">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <h2 className="h5 mb-0">Recent orders</h2>
              <Link className="btn btn-sm btn-outline-primary" to={basePath}>View all</Link>
            </div>
            {orders.length === 0 ? (
              <p className="text-secondary mb-0">No orders are available in your workspace yet.</p>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead>
                    <tr><th>Order</th><th>Status</th><th>Deadline</th><th /></tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order._id}>
                        <td>
                          <span className="fw-semibold">{order.orderNumber}</span>
                          <div className="small text-secondary">{order.title}</div>
                        </td>
                        <td><StatusBadge status={order.status} /></td>
                        <td>{order.deadline ? new Date(order.deadline).toLocaleDateString() : '—'}</td>
                        <td className="text-end">
                          <Link className="btn btn-sm btn-outline-primary" to={`${basePath}/${order._id}`}>
                            Open
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </>
  )
}

export default DashboardSummary
