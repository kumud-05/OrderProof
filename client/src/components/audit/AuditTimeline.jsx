import { Activity } from 'lucide-react'

function AuditTimeline({ logs }) {
  if (!logs.length) {
    return (
      <div className="text-center text-secondary py-4">
        <Activity className="mb-2" size={24} aria-hidden="true" />
        <p className="mb-0">No activity matches these filters.</p>
      </div>
    )
  }

  return (
    <ol className="list-group list-group-flush audit-timeline">
      {logs.map((log) => (
        <li className="list-group-item px-0 py-3" key={log._id}>
          <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
            <div>
              <p className="mb-1 fw-semibold">{log.description}</p>
              <div className="small text-secondary">
                {log.actor?.name || 'Unknown user'}
                {log.actor?.role ? ` · ${log.actor.role}` : ''}
              </div>
            </div>
            <time className="small text-secondary" dateTime={log.timestamp}>
              {new Date(log.timestamp).toLocaleString()}
            </time>
          </div>
          <span className="badge text-bg-light border text-secondary mt-2">
            {log.action.replaceAll('_', ' ').toLowerCase()}
          </span>
        </li>
      ))}
    </ol>
  )
}

export default AuditTimeline
