import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../../services/api'
import PageHeader from '../../components/common/PageHeader'
import StatusBadge from '../../components/common/StatusBadge'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import RevisionHistory from '../../components/orders/RevisionHistory'
import RevisionProposalForm from '../../components/orders/RevisionProposalForm'
import AuditHistory from '../../components/audit/AuditHistory'

function OrderDetail({ basePath, canManage = false, canArchive = false, canDelete = false }) {
  const { orderId } = useParams()
  const [order, setOrder] = useState(null)
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [revisionRefresh, setRevisionRefresh] = useState(0)

  useEffect(() => {
    let active = true
    api
      .get(`/orders/${orderId}`)
      .then(({ data }) => {
        if (!active) return
        setOrder(data.order)
        setStatus(data.order.status)
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || 'Could not load this order.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [orderId])

  const saveStatus = async () => {
    setSaving(true)
    setError('')
    try {
      const { data } = await api.patch(`/orders/${orderId}/status`, { status })
      setOrder(data.order)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update status.')
    } finally {
      setSaving(false)
    }
  }

  const toggleArchive = async () => {
    const action = order.isArchived ? 'restore' : 'archive'
    if (!window.confirm(`Are you sure you want to ${action} ${order.orderNumber}?`)) return

    setSaving(true)
    setError('')
    try {
      const { data } = await api.patch(`/orders/${orderId}/archive`, {
        isArchived: !order.isArchived,
      })
      setOrder(data.order)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not change archive state.')
    } finally {
      setSaving(false)
    }
  }

  const deleteOrder = async () => {
    if (!window.confirm('Are you sure you want to delete this order? This order will be moved to the deleted state and will no longer appear in active order listings.')) return
    setSaving(true)
    setError('')
    try {
      await api.delete(`/orders/${orderId}`)
      window.location.assign(basePath)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not delete this order.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <section className="content-card"><LoadingSpinner label="Loading order" /></section>
  if (!order) return <div className="alert alert-danger" role="alert">{error || 'Order not found.'}</div>

  return (
    <>
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
        <PageHeader
          title={order.orderNumber}
          description={order.title}
        />
        {canManage && (
          <Link className="btn btn-primary" to={`${basePath}/${orderId}/edit`}>
            Edit order
          </Link>
        )}
        {canDelete && (
          <button className="btn btn-outline-danger" disabled={saving} onClick={deleteOrder} type="button">
            Delete order
          </button>
        )}
      </div>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      <section className="content-card">
        <div className="d-flex flex-wrap align-items-center gap-2 mb-4">
          <StatusBadge status={order.status} />
          {order.isArchived && <span className="badge text-bg-dark">Archived</span>}
        </div>
        <dl className="row mb-0">
          <dt className="col-md-3">Customer</dt>
          <dd className="col-md-9">{order.customer?.name || '—'}{order.customer?.email ? ` · ${order.customer.email}` : ''}</dd>
          <dt className="col-md-3">Created by</dt>
          <dd className="col-md-9">{order.createdBy?.name || '—'}</dd>
          <dt className="col-md-3">Quantity</dt>
          <dd className="col-md-9">{order.quantity}</dd>
          <dt className="col-md-3">Quotation</dt>
          <dd className="col-md-9">{order.quotation}</dd>
          <dt className="col-md-3">Deadline</dt>
          <dd className="col-md-9">{order.deadline ? new Date(order.deadline).toLocaleDateString() : '—'}</dd>
          <dt className="col-md-3">Current version</dt>
          <dd className="col-md-9">v{order.revisionVersionCounter ?? 0}</dd>
          <dt className="col-md-3">Created</dt>
          <dd className="col-md-9">{order.createdAt ? new Date(order.createdAt).toLocaleString() : '—'}</dd>
          <dt className="col-md-3">Description</dt>
          <dd className="col-md-9">{order.description || '—'}</dd>
          <dt className="col-md-3">Specifications</dt>
          <dd className="col-md-9">
            <pre className="mb-0 bg-light border rounded p-3 overflow-auto">
              {JSON.stringify(order.specifications ?? {}, null, 2)}
            </pre>
          </dd>
        </dl>
        {canManage && (
          <div className="d-flex flex-wrap align-items-end gap-2 border-top pt-4 mt-4">
            <div>
              <label className="form-label" htmlFor="detail-status">Status</label>
              <select
                className="form-select"
                id="detail-status"
                onChange={(event) => setStatus(event.target.value)}
                value={status}
              >
                {['Draft', 'Open', 'In Progress', 'Completed', 'Cancelled'].map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>
            <button className="btn btn-outline-primary" disabled={saving} onClick={saveStatus} type="button">
              Update status
            </button>
            {canArchive && (
              <button className="btn btn-outline-danger ms-md-auto" disabled={saving} onClick={toggleArchive} type="button">
                {order.isArchived ? 'Restore order' : 'Archive order'}
              </button>
            )}
          </div>
        )}
      </section>
      {canManage && (
        <RevisionProposalForm
          currentSpecifications={order.specifications}
          key={`${orderId}-${revisionRefresh}`}
          onCreated={() => setRevisionRefresh((current) => current + 1)}
          orderId={orderId}
        />
      )}
      <RevisionHistory key={`${orderId}-${revisionRefresh}`} orderId={orderId} />
      <section className="mt-4">
        <h2 className="h4 mb-3">Order activity</h2>
        <AuditHistory endpoint={`/orders/${orderId}/audit-logs`} />
      </section>
    </>
  )
}

export default OrderDetail
