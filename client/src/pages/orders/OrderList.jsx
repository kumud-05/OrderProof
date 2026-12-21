import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import api from '../../services/api'
import PageHeader from '../../components/common/PageHeader'
import StatusBadge from '../../components/common/StatusBadge'
import LoadingSpinner from '../../components/ui/LoadingSpinner'

function OrderList({ role, basePath, allowCreate = false, allowArchived = false, allowDelete = false, allowDeleted = false }) {
  const [orders, setOrders] = useState([])
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 })
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [archived, setArchived] = useState(false)
  const [deleted, setDeleted] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [actionError, setActionError] = useState('')
  const [actionMessage, setActionMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api
      .get('/orders', {
        params: {
          page: pagination.page,
          limit: 10,
          search: search || undefined,
          status: status || undefined,
          archived: allowArchived && archived ? 'true' : undefined,
          deleted: allowDeleted && deleted ? 'true' : undefined,
        },
      })
      .then(({ data }) => {
        if (!active) return
        setError('')
        setOrders(data.orders)
        setPagination(data.pagination)
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || 'Could not load orders.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [pagination.page, search, status, archived, allowArchived, deleted, allowDeleted, refreshKey])

  const changePage = (page) => {
    setError('')
    setLoading(true)
    setPagination((current) => ({ ...current, page }))
  }

  const removeOrder = async (order) => {
    if (!window.confirm('Are you sure you want to delete this order? This order will be moved to the deleted state and will no longer appear in active order listings.')) return
    setActionError('')
    setActionMessage('')
    try {
      await api.delete(`/orders/${order._id}`)
      setActionMessage(`Order ${order.orderNumber} was moved to the deleted state.`)
      setRefreshKey((current) => current + 1)
    } catch (requestError) {
      setActionError(requestError.response?.data?.message || 'Could not delete this order.')
    }
  }

  const restoreOrder = async (order) => {
    setActionError('')
    setActionMessage('')
    try {
      await api.patch(`/orders/${order._id}/restore`)
      setActionMessage(`Order ${order.orderNumber} was restored.`)
      setRefreshKey((current) => current + 1)
    } catch (requestError) {
      setActionError(requestError.response?.data?.message || 'Could not restore this order.')
    }
  }

  return (
    <>
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
        <PageHeader
          title={`${role} orders`}
          description="Search and review order records."
        />
        {allowCreate && (
          <Link className="btn btn-primary icon-button" to={`${basePath}/create`}>
            <Plus size={17} aria-hidden="true" />
            Create order
          </Link>
        )}
      </div>

      <div className="content-card mb-3">
        <div className="row g-2">
          <div className="col-md-6">
            <label className="form-label" htmlFor="order-search">Search</label>
            <input
              className="form-control"
              id="order-search"
              onChange={(event) => {
                setSearch(event.target.value)
                changePage(1)
              }}
              placeholder="Order number or title"
              value={search}
            />
          </div>
          <div className="col-md-3">
            <label className="form-label" htmlFor="order-status">Status</label>
            <select
              className="form-select"
              id="order-status"
              onChange={(event) => {
                setStatus(event.target.value)
                changePage(1)
              }}
              value={status}
            >
              <option value="">All statuses</option>
              {['Draft', 'Open', 'In Progress', 'Completed', 'Cancelled'].map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div>
          {allowArchived && (
            <div className="col-md-3 d-flex align-items-end">
              <div className="form-check mb-2">
                <input
                  checked={archived}
                  className="form-check-input"
                  id="archived-orders"
                  onChange={(event) => {
                    setArchived(event.target.checked)
                    changePage(1)
                  }}
                  type="checkbox"
                />
                <label className="form-check-label" htmlFor="archived-orders">
                  Show archived
                </label>
              </div>
            </div>
          )}
            {allowDeleted && (
              <div className="col-md-3 d-flex align-items-end">
                <div className="form-check mb-2">
                  <input
                    checked={deleted}
                    className="form-check-input"
                    id="deleted-orders"
                    onChange={(event) => {
                      setDeleted(event.target.checked)
                      changePage(1)
                    }}
                    type="checkbox"
                  />
                  <label className="form-check-label" htmlFor="deleted-orders">
                    Show deleted
                  </label>
                </div>
              </div>
            )}
        </div>
      </div>

        {actionMessage && <div className="alert alert-success" role="status">{actionMessage}</div>}
        {actionError && <div className="alert alert-danger" role="alert">{actionError}</div>}

      {loading ? (
        <section className="content-card">
          <LoadingSpinner label="Loading orders" />
        </section>
      ) : error ? (
        <section className="alert alert-danger" role="alert">{error}</section>
      ) : orders.length === 0 ? (
        <section className="content-card text-center text-secondary">
          No orders match the selected filters.
        </section>
      ) : (
        <div className="table-responsive content-card p-0">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Created by</th>
                <th>Quantity</th>
                <th>Quotation</th>
                <th>Status</th>
                <th>Version</th>
                <th>Deadline</th>
                <th>Created</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order._id}>
                  <td>
                    <Link
                      className="fw-semibold text-decoration-none"
                      to={`${basePath}/${order._id}`}
                    >
                      {order.orderNumber}
                    </Link>
                    <div className="text-secondary small">{order.title}</div>
                  </td>
                  <td>{order.customer?.name ?? '—'}</td>
                  <td>{order.createdBy?.name ?? '—'}</td>
                  <td>{order.quantity}</td>
                  <td>{order.quotation}</td>
                  <td><StatusBadge status={order.status} /></td>
                  <td>v{order.revisionVersionCounter ?? 0}</td>
                  <td>{order.deadline ? new Date(order.deadline).toLocaleDateString() : '—'}</td>
                  <td>{order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '—'}</td>
                  <td className="text-end">
                    <Link className="btn btn-sm btn-outline-primary" to={`${basePath}/${order._id}`}>
                      View
                    </Link>
                    {allowDelete && !deleted && (
                      <button className="btn btn-sm btn-outline-danger ms-2" onClick={() => removeOrder(order)} type="button">
                        Delete
                      </button>
                    )}
                    {allowDeleted && deleted && (
                      <button className="btn btn-sm btn-outline-success ms-2" onClick={() => restoreOrder(order)} type="button">
                        Restore
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination.pages > 1 && (
        <nav className="d-flex justify-content-end mt-3" aria-label="Order pages">
          <ul className="pagination mb-0">
            {Array.from({ length: pagination.pages }, (_, index) => index + 1).map((page) => (
              <li className={`page-item${page === pagination.page ? ' active' : ''}`} key={page}>
                <button className="page-link" onClick={() => changePage(page)} type="button">
                  {page}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  )
}

export default OrderList
