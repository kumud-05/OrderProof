import { useEffect, useState } from 'react'
import api from '../../services/api'
import LoadingSpinner from '../ui/LoadingSpinner'
import AuditTimeline from './AuditTimeline'

const initialFilters = {
  actor: '',
  action: '',
  entityType: '',
  from: '',
  to: '',
}

const systemActions = [
  'USER_REGISTERED',
  'USER_LOGIN',
  'USER_LOGOUT',
  'USER_ROLE_ASSIGNED',
  'ORDER_CREATED',
  'ORDER_UPDATED',
  'ORDER_STATUS_CHANGED',
  'ORDER_ARCHIVED',
  'ORDER_RESTORED',
  'ORDER_DELETED',
  'REVISION_CREATED',
  'REVISION_APPROVED',
  'REVISION_REJECTED',
]

const orderActions = [
  'ORDER_CREATED',
  'ORDER_UPDATED',
  'ORDER_STATUS_CHANGED',
  'ORDER_ARCHIVED',
  'ORDER_RESTORED',
  'ORDER_DELETED',
  'REVISION_CREATED',
  'REVISION_APPROVED',
  'REVISION_REJECTED',
]

const dateFilter = (date, isEnd) => {
  if (!date) return ''
  const parsed = new Date(`${date}T${isEnd ? '23:59:59.999' : '00:00:00.000'}`)
  return parsed.toISOString()
}

function AuditHistory({ endpoint, orderActivity = false }) {
  const [filters, setFilters] = useState(initialFilters)
  const [draftFilters, setDraftFilters] = useState(initialFilters)
  const [page, setPage] = useState(1)
  const [logs, setLogs] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const params = new URLSearchParams({ page: String(page), limit: '20' })
    if (filters.actor) params.set('actor', filters.actor)
    if (filters.action) params.set('action', filters.action)
    if (filters.entityType) params.set('entityType', filters.entityType)
    if (filters.from) params.set('from', dateFilter(filters.from, false))
    if (filters.to) params.set('to', dateFilter(filters.to, true))

    api
      .get(`${endpoint}?${params.toString()}`)
      .then(({ data }) => {
        if (!active) return
        setLogs(data.logs)
        setPagination(data.pagination)
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || 'Could not load audit history.')
          setLogs([])
          setPagination(null)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [endpoint, filters, page])

  const updateDraft = (field) => (event) => {
    setDraftFilters((current) => ({ ...current, [field]: event.target.value }))
  }

  const applyFilters = (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    setFilters({ ...draftFilters })
    setPage(1)
  }

  const clearFilters = () => {
    setLoading(true)
    setError('')
    setDraftFilters(initialFilters)
    setFilters(initialFilters)
    setPage(1)
  }

  return (
    <section className="content-card">
      <form className="row g-3 align-items-end mb-4" onSubmit={applyFilters}>
        <div className="col-12 col-md-6 col-xl-3">
          <label className="form-label" htmlFor="audit-action">Action</label>
          <select className="form-select" id="audit-action" onChange={updateDraft('action')} value={draftFilters.action}>
            <option value="">All actions</option>
            {(orderActivity ? orderActions : systemActions).map((action) => (
              <option key={action} value={action}>{action.replaceAll('_', ' ').toLowerCase()}</option>
            ))}
          </select>
        </div>
        <div className="col-12 col-md-6 col-xl-2">
          <label className="form-label" htmlFor="audit-entity">Entity</label>
          <select className="form-select" id="audit-entity" onChange={updateDraft('entityType')} value={draftFilters.entityType}>
            <option value="">All entities</option>
            {(orderActivity ? ['Order', 'Revision'] : ['User', 'Order', 'Revision']).map((entity) => (
              <option key={entity} value={entity}>{entity}</option>
            ))}
          </select>
        </div>
        <div className="col-12 col-md-6 col-xl-2">
          <label className="form-label" htmlFor="audit-actor">Actor ID</label>
          <input
            className="form-control"
            id="audit-actor"
            onChange={updateDraft('actor')}
            placeholder="Optional user ID"
            value={draftFilters.actor}
          />
        </div>
        <div className="col-6 col-md-3 col-xl-2">
          <label className="form-label" htmlFor="audit-from">From</label>
          <input className="form-control" id="audit-from" onChange={updateDraft('from')} type="date" value={draftFilters.from} />
        </div>
        <div className="col-6 col-md-3 col-xl-2">
          <label className="form-label" htmlFor="audit-to">To</label>
          <input className="form-control" id="audit-to" onChange={updateDraft('to')} type="date" value={draftFilters.to} />
        </div>
        <div className="col-12 col-xl-1 d-flex gap-2">
          <button className="btn btn-primary flex-grow-1" type="submit">Apply</button>
        </div>
        <div className="col-12">
          <button className="btn btn-link btn-sm px-0" onClick={clearFilters} type="button">Clear filters</button>
        </div>
      </form>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {loading ? (
        <LoadingSpinner label="Loading audit history" />
      ) : (
        <AuditTimeline logs={logs} />
      )}

      {pagination && pagination.pages > 1 && (
        <nav aria-label="Audit history pages" className="d-flex justify-content-between align-items-center border-top pt-3 mt-3">
          <button
            className="btn btn-outline-secondary btn-sm"
            disabled={page <= 1 || loading}
            onClick={() => {
              setLoading(true)
              setError('')
              setPage((current) => current - 1)
            }}
            type="button"
          >
            Previous
          </button>
          <span className="small text-secondary">
            Page {pagination.page} of {pagination.pages} · {pagination.total} events
          </span>
          <button
            className="btn btn-outline-secondary btn-sm"
            disabled={page >= pagination.pages || loading}
            onClick={() => {
              setLoading(true)
              setError('')
              setPage((current) => current + 1)
            }}
            type="button"
          >
            Next
          </button>
        </nav>
      )}
    </section>
  )
}

export default AuditHistory
