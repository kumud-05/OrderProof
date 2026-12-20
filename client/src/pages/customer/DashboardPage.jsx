import PageHeader from '../../components/common/PageHeader'

function DashboardPage() {
  return (
    <>
      <PageHeader title="Customer dashboard" description="Your order updates in one place." />
      <section className="dashboard-welcome">
        <h2>Welcome to OrderProof</h2>
        <p>
          Customers can follow their orders, review proposed changes, and
          respond to approval requests from this workspace.
        </p>
      </section>
    </>
  )
}

export default DashboardPage
