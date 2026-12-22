import { useCallback, useEffect, useState } from 'react'
import api from '../../services/api'
import PageHeader from '../../components/common/PageHeader'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { flattenSpecifications, formatValue } from '../../components/orders/SpecificationUtils'

function ApprovalsPage() {
  const [revisions, setRevisions] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [details, setDetails] = useState(null)
  const [loading, setLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)
  const [error, setError] = useState('')
  const [refreshError, setRefreshError] = useState('')
  const [message, setMessage] = useState('')
  const [reason, setReason] = useState('')
  const [rejecting, setRejecting] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const loadPending = useCallback(async () => {
    try {
      const { data } = await api.get('/approvals/pending')
      setError('')
      setRefreshError('')
      setRevisions(data.revisions)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load pending approvals.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(loadPending, 0)
    return () => window.clearTimeout(timer)
  }, [loadPending])

  const selectRevision = async (revisionId) => {
    setSelectedId(revisionId)
    setDetails(null)
    setReason('')
    setRejecting(false)
    setMessage('')
    setDetailLoading(true)
    setError('')
    try {
      const { data } = await api.get(`/approvals/${revisionId}`)
      setDetails(data.revision)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load this proposal.')
    } finally {
      setDetailLoading(false)
    }
  }

  const decide = async (decision) => {
    if (decision === 'reject' && !reason.trim()) {
      setError('Please provide a reason before rejecting this proposal.')
      return
    }
    const decisionLabel = decision === 'approve' ? 'approve' : 'reject'
    if (!window.confirm(`Are you sure you want to ${decisionLabel} this proposed change?`)) return

    setSubmitting(true)
    setError('')
    setRefreshError('')
    setMessage('')
    try {
      const { data } = await api.patch(
        `/approvals/${selectedId}/${decision}`,
        decision === 'reject' ? { rejectionReason: reason.trim() } : {},
      )
      setMessage(data.message)
      setDetails(data.revision)
      await loadPending()
      try {
        const { data: detailData } = await api.get(`/approvals/${selectedId}`)
        setDetails(detailData.revision)
      } catch {
        setRefreshError('Your decision was saved, but the latest proposal details could not be refreshed.')
      }
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          `Could not ${decision} this proposal.`,
      )
      if (requestError.response?.data?.staleRevision) {
        await selectRevision(selectedId)
      }
    } finally {
      setSubmitting(false)
      setRejecting(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Customer approvals"
        description="Review proposed order specification changes before deciding."
      />
      {message && <div className="alert alert-success" role="status">{message}</div>}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {refreshError && <div className="alert alert-warning" role="status">{refreshError}</div>}

      {loading ? (
        <section className="content-card"><LoadingSpinner label="Loading pending approvals" /></section>
      ) : revisions.length === 0 ? (
        <section className="content-card text-center">
          <h2 className="h5">You’re all caught up</h2>
          <p className="text-secondary mb-0">There are no pending order changes to review.</p>
        </section>
      ) : (
        <div className="row g-3">
          <div className="col-lg-4">
            <section className="content-card h-100">
              <h2 className="h6 mb-3">Pending proposals ({revisions.length})</h2>
              <div className="d-flex flex-column gap-2">
                {revisions.map((revision) => (
                  <button
                    className={`approval-list-item text-start${selectedId === revision._id ? ' active' : ''}`}
                    key={revision._id}
                    onClick={() => selectRevision(revision._id)}
                    type="button"
                  >
                    <span className="d-block fw-semibold">
                      {revision.order?.orderNumber || 'Order'} · Version {revision.versionNumber}
                    </span>
                    <span className="d-block small text-secondary">
                      {revision.order?.title || 'Order details'}
                    </span>
                    <span className="d-block small text-secondary mt-1">
                      Proposed by {revision.createdBy?.name || 'Business team'} ·{' '}
                      {new Date(revision.createdAt).toLocaleDateString()}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </div>
          <div className="col-lg-8">
            {!selectedId ? (
              <section className="content-card text-secondary">
                Select a proposal to review its specification changes.
              </section>
            ) : detailLoading ? (
              <section className="content-card"><LoadingSpinner label="Loading proposal details" /></section>
            ) : details ? (
              <ApprovalDetails
                details={details}
                onApprove={() => decide('approve')}
                onReject={() => decide('reject')}
                onReasonChange={setReason}
                onCancelReject={() => {
                  setRejecting(false)
                  setReason('')
                }}
                onStartReject={() => {
                  setRejecting(true)
                  setError('')
                }}
                reason={reason}
                rejecting={rejecting}
                submitting={submitting}
              />
            ) : (
              <section className="content-card text-secondary">
                Select a proposal to see the details.
              </section>
            )}
          </div>
        </div>
      )}
    </>
  )
}

function ApprovalDetails({
  details,
  onApprove,
  onCancelReject,
  onReject,
  onReasonChange,
  onStartReject,
  reason,
  rejecting,
  submitting,
}) {
  const previousRows = flattenSpecifications(details.previousSpecifications)
  const proposedRows = flattenSpecifications(details.newSpecifications)
  const previous = Object.fromEntries(previousRows.map(({ name, value }) => [name, value]))
  const proposed = Object.fromEntries(proposedRows.map(({ name, value }) => [name, value]))
  const keys = new Set([...Object.keys(previous), ...Object.keys(proposed)])
  const changed = (key) => JSON.stringify(previous[key]) !== JSON.stringify(proposed[key])

  return (
    <section className="content-card">
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
        <div>
          <h2 className="h5 mb-1">
            {details.order?.orderNumber || 'Order'} · Version {details.versionNumber}
          </h2>
          <p className="small text-secondary mb-0">
            Proposed by {details.createdBy?.name || 'Business team'} ·{' '}
            {new Date(details.createdAt).toLocaleString()}
          </p>
        </div>
        <span className="badge text-bg-warning">
          {details.approvalStatus || (details.status === 'Pending' ? 'PENDING' : details.status)}
        </span>
      </div>
      <p className="my-3">{details.changeSummary}</p>
      <div className="table-responsive">
        <table className="table table-bordered align-middle">
          <thead className="table-light">
            <tr><th>Specification</th><th>Current</th><th>Proposed</th></tr>
          </thead>
          <tbody>
            {[...keys].map((key) => (
              <tr className={changed(key) ? 'table-warning' : ''} key={key}>
                <th scope="row">{key}</th>
                <td>{previous[key] === undefined ? '—' : formatValue(previous[key])}</td>
                <td>{proposed[key] === undefined ? '—' : formatValue(proposed[key])}</td>
              </tr>
            ))}
            {keys.size === 0 && (
              <tr><td className="text-secondary" colSpan="3">No specification values.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {details.approvalStatus === 'APPROVED' || details.status === 'Approved' ? (
        <DecisionRecord decision="APPROVED" details={details} />
      ) : details.approvalStatus === 'REJECTED' || details.status === 'Rejected' ? (
        <DecisionRecord decision="REJECTED" details={details} />
      ) : (
        <div className="border-top pt-3">
          {rejecting && (
            <div className="mb-3">
              <label className="form-label" htmlFor="approval-reason">Reason for rejection</label>
              <textarea
                className="form-control"
                id="approval-reason"
                maxLength={1000}
                minLength={3}
                onChange={(event) => onReasonChange(event.target.value)}
                required
                rows={3}
                value={reason}
              />
            </div>
          )}
          <div className="d-flex flex-wrap gap-2">
            <button className="btn btn-success" disabled={submitting} onClick={onApprove} type="button">
              {submitting ? 'Saving…' : 'Approve changes'}
            </button>
            {rejecting ? (
              <>
                <button className="btn btn-danger" disabled={submitting || reason.trim().length < 3} onClick={onReject} type="button">
                  Reject proposal
                </button>
                <button className="btn btn-outline-secondary" disabled={submitting} onClick={onCancelReject} type="button">
                  Cancel
                </button>
              </>
            ) : (
              <button className="btn btn-outline-danger" disabled={submitting} onClick={onStartReject} type="button">
                Reject
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  )
}

function DecisionRecord({ decision, details }) {
  return (
    <div className={`alert ${decision === 'APPROVED' ? 'alert-success' : 'alert-secondary'} mb-0`}>
      <strong>{decision === 'APPROVED' ? 'Approved' : 'Rejected'}</strong>
      {details.reviewedBy?.name && ` by ${details.reviewedBy.name}`}
      {details.reviewedAt && ` on ${new Date(details.reviewedAt).toLocaleString()}`}
      {details.rejectionReason && <p className="mb-0 mt-2">Reason: {details.rejectionReason}</p>}
    </div>
  )
}

export default ApprovalsPage
