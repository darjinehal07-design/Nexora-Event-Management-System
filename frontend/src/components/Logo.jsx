import { Link } from 'react-router-dom'

// Text-based logo: a cobalt "N" tile plus the NEXORA EVENTS wordmark.
export default function Logo({ className = '' }) {
  return (
    <Link to="/" className={`flex items-center gap-2.5 ${className}`} aria-label="Nexora Events home">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-cobalt font-display text-xl font-extrabold text-white shadow-[0_0_24px_rgba(23,63,173,0.7)]">N</span>
      <span className="font-display text-xl font-extrabold leading-none tracking-wide text-white">
        NEXORA <span className="text-azure">EVENTS</span>
      </span>
    </Link>
  )
}
