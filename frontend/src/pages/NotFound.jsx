import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="hero-title" style={{ fontSize: 'clamp(5rem, 18vw, 10rem)' }}>404</p>
      <h1 className="mt-2 text-4xl font-bold text-white">This page doesn't exist</h1>
      <p className="mt-2 text-muted">The link may be broken or the page may have moved.</p>
      <Link to="/" className="btn btn-primary mt-8">Back to home</Link>
    </div>
  )
}
