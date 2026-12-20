import { ClipboardCheck, History, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

const features = [
  {
    title: 'Track every change',
    description: 'Keep order updates and revisions organized in one clear place.',
    icon: ClipboardCheck,
  },
  {
    title: 'Get clear approvals',
    description: 'Give customers a straightforward way to review proposed changes.',
    icon: ShieldCheck,
  },
  {
    title: 'Keep a useful history',
    description: 'Make important order activity easier for your team to follow.',
    icon: History,
  },
]

function HomePage() {
  return (
    <div className="container pb-5">
      <section className="home-hero">
        <span className="eyebrow">Order changes, made clear</span>
        <h1>Keep every order update in sync.</h1>
        <p>
          OrderProof helps small businesses track order revisions, collect
          customer approvals, and keep a dependable history of important changes.
        </p>
        <div className="hero-actions">
          <Link className="btn btn-primary btn-lg" to="/register">
            Create an account
          </Link>
          <Link className="btn btn-outline-secondary btn-lg" to="/login">
            Login
          </Link>
        </div>
      </section>
      <section className="row g-3" aria-label="OrderProof features">
        {features.map(({ title, description, icon: Icon }) => (
          <div className="col-md-4" key={title}>
            <article className="home-feature">
              <span className="home-feature-icon" aria-hidden="true">
                <Icon size={21} />
              </span>
              <h2>{title}</h2>
              <p>{description}</p>
            </article>
          </div>
        ))}
      </section>
    </div>
  )
}

export default HomePage
