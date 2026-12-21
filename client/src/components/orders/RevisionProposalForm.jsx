import { useState } from 'react'
import api from '../../services/api'

const toRows = (specifications) =>
  Object.entries(specifications ?? {}).map(([name, value]) => ({
    id: `${name}-${Math.random()}`,
    name,
    value: typeof value === 'string' ? value : JSON.stringify(value),
  }))

function RevisionProposalForm({ orderId, currentSpecifications, onCreated }) {
  const [rows, setRows] = useState(() => toRows(currentSpecifications))
  const [changeSummary, setChangeSummary] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const updateRow = (id, field, value) => {
    setRows((current) => current.map((row) =>
      row.id === id ? { ...row, [field]: value } : row,
    ))
  }

  const submit = async (event) => {
    event.preventDefault()
    setError('')

    if (rows.some((row) => !row.name.trim() || !row.value.trim())) {
      setError('Specification names and values cannot be empty.')
      return
    }
    const names = rows.map((row) => row.name.trim().toLowerCase())
    if (new Set(names).size !== names.length) {
      setError('Specification names must be unique.')
      return
    }
    const newSpecifications = Object.fromEntries(
      rows.map((row) => [row.name.trim(), row.value]),
    )

    setSubmitting(true)
    try {
      await api.post(`/orders/${orderId}/revisions`, {
        newSpecifications,
        changeSummary,
      })
      setChangeSummary('')
      onCreated()
    } catch (requestError) {
      const data = requestError.response?.data
      setError(
        data?.errors?.map((item) => `${item.field}: ${item.message}`).join(' ') ??
          data?.message ??
          'Could not submit revision proposal.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="content-card mt-4">
      <h2 className="h5 mb-1">Propose specification changes</h2>
      <p className="small text-secondary mb-3">
        This creates a versioned proposal only. The order's current specifications stay unchanged.
      </p>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      <form onSubmit={submit}>
        <div className="mb-3">
          <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
            <span className="form-label mb-0">Specifications</span>
            <button
              className="btn btn-sm btn-outline-primary"
              onClick={() => setRows((current) => [
                ...current,
                { id: `${Date.now()}-${current.length}`, name: '', value: '' },
              ])}
              type="button"
            >
              Add specification
            </button>
          </div>
          {rows.length === 0 && (
            <p className="small text-secondary">Add a specification to begin.</p>
          )}
          <div className="d-flex flex-column gap-2">
            {rows.map((row) => (
              <div className="row g-2" key={row.id}>
                <div className="col-md-5">
                  <input
                    aria-label="Specification name"
                    className="form-control"
                    onChange={(event) => updateRow(row.id, 'name', event.target.value)}
                    placeholder="Specification name"
                    value={row.name}
                  />
                </div>
                <div className="col-md-5">
                  <input
                    aria-label="Specification value"
                    className="form-control"
                    onChange={(event) => updateRow(row.id, 'value', event.target.value)}
                    placeholder="Specification value"
                    value={row.value}
                  />
                </div>
                <div className="col-md-2">
                  <button
                    className="btn btn-outline-danger w-100"
                    onClick={() => setRows((current) => current.filter((item) => item.id !== row.id))}
                    type="button"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="mb-3">
          <label className="form-label" htmlFor="revision-summary">Change summary</label>
          <textarea
            className="form-control"
            id="revision-summary"
            maxLength={1000}
            minLength={3}
            onChange={(event) => setChangeSummary(event.target.value)}
            required
            rows={2}
            value={changeSummary}
          />
        </div>
        <button className="btn btn-primary" disabled={submitting} type="submit">
          {submitting ? 'Submitting…' : 'Submit proposal'}
        </button>
      </form>
    </section>
  )
}

export default RevisionProposalForm
