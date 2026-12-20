import PageHeader from '../../components/common/PageHeader'

function DashboardPage() {
  return (
    <>
      <PageHeader title="Admin dashboard" description="Your business overview starts here." />
      <section className="dashboard-welcome">
        <h2>Welcome to your workspace</h2>
        <p>
          Admins manage team access, oversee orders, and review audit history.
          Use the navigation to move between these areas.
        </p>
      </section>
    </>
  )
}

export default DashboardPage
