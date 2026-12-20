import PageHeader from '../../components/common/PageHeader'

function DashboardPage() {
  return (
    <>
      <PageHeader title="Staff dashboard" description="Your order work starts here." />
      <section className="dashboard-welcome">
        <h2>Welcome to your workspace</h2>
        <p>
          Staff create and maintain customer orders, prepare revisions, and
          follow the approval process. Use the navigation to manage orders.
        </p>
      </section>
    </>
  )
}

export default DashboardPage
