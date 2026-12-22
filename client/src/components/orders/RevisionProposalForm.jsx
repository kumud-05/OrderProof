import { useState } from 'react'
import api from '../../services/api'
import SpecificationEditor from './SpecificationEditor'

function RevisionProposalForm({ orderId, currentSpecifications, onCreated }) {
  const [specifications, setSpecifications] = useState(
    currentSpecifications && typeof currentSpecifications === 'object' && !Array.isArray(currentSpecifications)
      ? currentSpecifications
      : {},
  )
  const [changeSummary, setChangeSummary] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [editorValid, setEditorValid] = useState(
    Object.keys(specifications ?? {}).length > 0,
  )

  const submit = async (event) => {
    event.preventDefault()
    setError('')

    const entries = Object.entries(specifications ?? {})
    if (!editorValid || entries.length === 0) {
      setError('Add at least one complete, unique specification.')
      return
    }
    if (entries.some(([name, value]) => !name.trim() || String(value).trim() === '')) {
      setError('Specification names and values cannot be empty.')
      return
    }
    const names = entries.map(([name]) => name.trim().toLowerCase())
    if (new Set(names).size !== names.length) {
      setError('Specification names must be unique.')
      return
    }
    const newSpecifications = Object.fromEntries(
      entries.map(([name, value]) => [name.trim(), value]),
    )

    setSubmitting(true)
    try {
      await api.post(`/orders/${orderId}/revisions`, {
        newSpecifications,
        changeSummary,
      })
      setChangeSummary('')
      onCreated?.()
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
        <SpecificationEditor
          idPrefix={`revision-${orderId}`}
          onChange={setSpecifications}
          onValidityChange={setEditorValid}
          required
          value={specifications}
        />
        <div className="mb-3 mt-3">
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
