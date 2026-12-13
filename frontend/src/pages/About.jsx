import { Link } from 'react-router-dom'
import GlassCard from '../components/GlassCard'

const VALUES = [
  { title: 'Fair access', text: 'Seat counts are protected by database transactions, so tickets are never oversold.' },
  { title: 'Clear pricing', text: 'The price you book at is the price you keep, even if the organiser changes it later.' },
  { title: 'Built for organisers', text: 'Create events, add seats and watch bookings arrive from a single dashboard.' },
]

export default function About() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <h1 className="hero-title" style={{ fontSize: 'clamp(2.4rem, 6vw, 4.4rem)' }}>About Nexora Events</h1>
      <p className="mt-6 max-w-2xl text-lg text-snow/80">
        Nexora Events is a ticketing platform for live experiences. We believe finding and booking an event should feel as good as being there, so we focus on a fast search, honest availability and instant confirmation.
      </p>
      <div className="mt-12 grid gap-5 md:grid-cols-3">
        {VALUES.map((v) => (
          <GlassCard key={v.title} hover className="p-6">
            <h2 className="text-3xl font-bold text-white">{v.title}</h2>
            <p className="mt-2 text-muted">{v.text}</p>
          </GlassCard>
        ))}
      </div>
      <GlassCard shine className="mt-12 p-8 text-center">
        <h2 className="text-4xl font-bold text-white">Where Every Moment Becomes an Experience.</h2>
        <Link to="/events" className="btn btn-primary mt-6">Explore events</Link>
      </GlassCard>
    </div>
  )
}
