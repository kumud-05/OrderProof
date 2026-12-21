const statusClasses = {
  Draft: 'secondary',
  Open: 'primary',
  'In Progress': 'warning',
  Completed: 'success',
  Cancelled: 'danger',
}

function StatusBadge({ status }) {
  return (
    <span className={`badge status-badge text-bg-${statusClasses[status] ?? 'secondary'}`}>
      {status}
    </span>
  )
}

export default StatusBadge
