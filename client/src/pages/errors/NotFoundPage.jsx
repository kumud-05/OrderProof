import { Link } from 'react-router-dom'

function NotFoundPage() {
  return (
    <main className="container py-5 text-center">
      <p className="eyebrow">Page not found</p>
      <h1 className="display-5 fw-bold text-dark">We couldn&apos;t find that page.</h1>
      <p className="text-secondary mb-4">
        The address may be incorrect, or the page may have moved.
      </p>
      <Link className="btn btn-primary" to="/">
        Back to home
      </Link>
    </main>
  )
}

export default NotFoundPage
