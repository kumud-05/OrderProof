import PageHeader from '../../components/common/PageHeader'
import AuditHistory from '../../components/audit/AuditHistory'

function AuditLogsPage() {
  return (
    <>
      <PageHeader
        title="Audit history"
        description="Review important actions recorded across your workspace."
      />
      <AuditHistory endpoint="/audit-logs" />
    </>
  )
}

export default AuditLogsPage
