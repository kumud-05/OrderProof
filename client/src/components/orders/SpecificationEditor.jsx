import { useState } from 'react'

const formatEditorValue = (value) => {
  if (typeof value === 'string') return value
  if (value === null || value === undefined) return ''
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (Array.isArray(value)) return value.map(formatEditorValue).join(', ')
  if (typeof value === 'object') {
    return Object.entries(value)
      .map(([key, item]) => `${key}: ${formatEditorValue(item)}`)
      .join('; ')
  }
  return ''
}

const specificationsToRows = (specifications) => {
  if (!specifications || typeof specifications !== 'object' || Array.isArray(specifications)) {
    return [{ id: 'specification-1', name: '', value: '' }]
  }

  const entries = Object.entries(specifications)
  if (entries.length === 0) return [{ id: 'specification-1', name: '', value: '' }]

  return entries.map(([name, value], index) => ({
    id: `specification-${index + 1}`,
    name,
    value: formatEditorValue(value),
  }))
}

function SpecificationEditor({
  value = {},
  onChange,
  error = '',
  idPrefix = 'specification',
  addLabel = 'Add specification',
  required = false,
  onValidityChange,
}) {
  const [rows, setRows] = useState(() => specificationsToRows(value))
  const [validationError, setValidationError] = useState('')

  const updateRows = (nextRows) => {
    setRows(nextRows)
    const filledRows = nextRows.filter((row) => row.name.trim() || row.value)
    const partial = filledRows.some((row) => !row.name.trim() || !row.value.trim())
    const names = filledRows.map((row) => row.name.trim().toLowerCase())
    const duplicate = new Set(names).size !== names.length
    const nextError = partial
      ? 'Specification names and values cannot be empty.'
      : duplicate
        ? 'Specification names must be unique.'
        : ''
    setValidationError(nextError)
    onValidityChange?.(!nextError && (!required || filledRows.length > 0))
    onChange?.(Object.fromEntries(filledRows.map((row) => [row.name.trim(), row.value])))
  }

  const updateRow = (id, field, nextValue) => {
    updateRows(rows.map((row) => (row.id === id ? { ...row, [field]: nextValue } : row)))
  }

  const addRow = () => {
    updateRows([
      ...rows,
      { id: `${idPrefix}-${Date.now()}-${rows.length}`, name: '', value: '' },
    ])
  }

  const removeRow = (id) => {
    const remaining = rows.filter((row) => row.id !== id)
    updateRows(remaining.length ? remaining : [{ id: `${idPrefix}-${Date.now()}`, name: '', value: '' }])
  }

  return (
    <div>
      <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
        <span className="form-label mb-0">Specifications</span>
        <button className="btn btn-sm btn-outline-primary" onClick={addRow} type="button">
          {addLabel}
        </button>
      </div>
      {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}
      {validationError && <div className="alert alert-danger py-2" role="alert">{validationError}</div>}
      <div className="d-flex flex-column gap-2">
        {rows.map((row) => (
          <div className="row g-2" key={row.id}>
            <div className="col-md-5">
              <label className="form-label visually-hidden" htmlFor={`${idPrefix}-name-${row.id}`}>
                Specification name
              </label>
              <input
                className="form-control"
                id={`${idPrefix}-name-${row.id}`}
                onChange={(event) => updateRow(row.id, 'name', event.target.value)}
                placeholder="Specification name"
                value={row.name}
              />
            </div>
            <div className="col-md-5">
              <label className="form-label visually-hidden" htmlFor={`${idPrefix}-value-${row.id}`}>
                Specification value
              </label>
              <input
                className="form-control"
                id={`${idPrefix}-value-${row.id}`}
                onChange={(event) => updateRow(row.id, 'value', event.target.value)}
                placeholder="Specification value"
                value={row.value}
              />
            </div>
            <div className="col-md-2">
              <button
                aria-label={`Remove ${row.name || 'specification'}`}
                className="btn btn-outline-danger w-100"
                onClick={() => removeRow(row.id)}
                type="button"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default SpecificationEditor
