import PageHeader from './PageHeader'

function ModulePage({ title, description }) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <section className="content-card" aria-label={`${title} information`}>
        <p className="mb-0 text-secondary">
          This section is ready for its OrderProof workflow to be added.
        </p>
      </section>
    </>
  )
}

export default ModulePage
