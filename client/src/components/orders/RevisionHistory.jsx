import { useEffect, useState } from 'react'
import api from '../../services/api'
import LoadingSpinner from '../ui/LoadingSpinner'
import { flattenSpecifications, formatValue } from './SpecificationUtils'

function RevisionHistory({ orderId }) {
  const [revisions, setRevisions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [comparison, setComparison] = useState(null)
  const [compareLoading, setCompareLoading] = useState(false)

  useEffect(() => {
    let active = true
    api
      .get(`/orders/${orderId}/revisions`)
      .then(({ data }) => {
        if (active) setRevisions(data.revisions)
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || 'Could not load revision history.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [orderId])

  const showComparison = async (revisionId) => {
    if (selectedId === revisionId) {
      setSelectedId('')
      setComparison(null)
      return
    }

    setSelectedId(revisionId)
    setComparison(null)
    setCompareLoading(true)
    setError('')
    try {
      const { data } = await api.get(
        `/orders/${orderId}/revisions/${revisionId}/compare`,
      )
      setComparison(data)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not compare this revision.')
    } finally {
      setCompareLoading(false)
    }
  }

  return (
    <section className="content-card mt-4">
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
        <div>
          <h2 className="h5 mb-1">Revision history</h2>
          <p className="small text-secondary mb-0">
            Proposed specification changes are recorded without changing the order.
          </p>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading revision history" />
      ) : error ? (
        <div className="alert alert-danger mb-0" role="alert">{error}</div>
      ) : revisions.length === 0 ? (
        <p className="text-secondary mb-0">No specification revisions have been proposed.</p>
      ) : (
        <div className="d-flex flex-column gap-2">
          {revisions.map((revision) => (
            <article className="revision-history-item" key={revision._id}>
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                <div>
                  <div className="fw-semibold">
                    Version {revision.versionNumber}
                    <span className={`badge ms-2 ${
                      (revision.approvalStatus === 'APPROVED' || revision.status === 'Approved')
                        ? 'text-bg-success'
                        : (revision.approvalStatus === 'REJECTED' || revision.status === 'Rejected')
                          ? 'text-bg-danger'
                          : 'text-bg-warning'
                    }`}>
                      {revision.approvalStatus || revision.status || 'PENDING'}
                    </span>
                  </div>
                  <div className="small text-secondary mt-1">
                    Proposed by {revision.createdBy?.name || 'Unknown'} ·{' '}
                    {new Date(revision.createdAt).toLocaleString()}
                  </div>
                  <p className="mb-0 mt-2">{revision.changeSummary}</p>
                  {revision.reviewedAt && (
                    <p className="small text-secondary mb-0 mt-1">
                      Reviewed{revision.reviewedBy?.name ? ` by ${revision.reviewedBy.name}` : ''}
                      {' · '}{new Date(revision.reviewedAt).toLocaleString()}
                      {revision.rejectionReason ? ` · ${revision.rejectionReason}` : ''}
                    </p>
                  )}
                </div>
                <button
                  className="btn btn-sm btn-outline-primary"
                  onClick={() => showComparison(revision._id)}
                  type="button"
                >
                  {selectedId === revision._id ? 'Hide comparison' : 'Compare'}
                </button>
              </div>
              {selectedId === revision._id && (
                <div className="mt-3">
                  {compareLoading ? (
                    <LoadingSpinner label="Preparing comparison" />
                  ) : comparison ? (
                    <SpecificationComparison comparison={comparison} />
                  ) : (
                    <p className="small text-secondary mb-0">
                      Comparison is not available.
                    </p>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

function SpecificationComparison({ comparison }) {
  const previousRows = flattenSpecifications(comparison.revision.previousSpecifications)
  const proposedRows = flattenSpecifications(comparison.revision.newSpecifications)
  const previousValues = Object.fromEntries(previousRows.map(({ name, value }) => [name, value]))
  const proposedValues = Object.fromEntries(proposedRows.map(({ name, value }) => [name, value]))
  const keys = new Set([...Object.keys(previousValues), ...Object.keys(proposedValues)])
  const changedKeys = new Set((comparison.changedFields ?? []).map(({ field }) => field))

  return (
    <div className="table-responsive">
      <table className="table table-sm table-bordered align-middle mb-0">
        <thead className="table-light">
          <tr>
            <th>Specification</th>
            <th>Previous</th>
            <th>Proposed</th>
          </tr>
        </thead>
        <tbody>
          {[...keys].map((key) => {
            const previousValue = previousValues[key]
            const proposedValue = proposedValues[key]
            const changed = changedKeys.has(key) || JSON.stringify(previousValue) !== JSON.stringify(proposedValue)
            return (
              <tr className={changed ? 'table-warning' : ''} key={key}>
                <th scope="row">
                  {key}
                  {changed && <span className="visually-hidden"> changed</span>}
                </th>
                <td>{previousValue === undefined ? '—' : formatValue(previousValue)}</td>
                <td>{proposedValue === undefined ? '—' : formatValue(proposedValue)}</td>
              </tr>
            )
          })}
          {keys.size === 0 && (
            <tr>
              <td className="text-secondary" colSpan="3">No specification fields.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

export default RevisionHistory
