import { flattenSpecifications, formatValue } from './SpecificationUtils'

function SpecificationDisplay({ specifications, emptyMessage = 'No specifications added yet.', className = '' }) {
  const rows = flattenSpecifications(specifications)

  if (rows.length === 0) {
    return <p className={`text-secondary mb-0 ${className}`}>{emptyMessage}</p>
  }

  return (
    <div className={`table-responsive specification-display ${className}`}>
      <table className="table table-sm table-bordered align-middle mb-0">
        <thead className="table-light">
          <tr>
            <th scope="col">Specification</th>
            <th scope="col">Value</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ name, value }) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{formatValue(value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default SpecificationDisplay
