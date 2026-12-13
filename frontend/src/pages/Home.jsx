import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { ArrowRight, BadgeCheck, Mail, Quote, ShieldCheck, Sparkles, Zap } from 'lucide-react'
import EventCard from '../components/EventCard'
import GlassCard from '../components/GlassCard'
import { EventCardSkeleton } from '../components/LoadingSkeleton'
import { engagementService } from '../services/engagementService'
import { eventService } from '../services/eventService'
import { CATEGORIES, categoryLabel } from '../utils/constants'
import { getErrorMessage } from '../utils/format'

/* ---------- Hero card: "Your next unforgettable night" + a small "Seats left" box ---------- */
const BAR_HEIGHTS = [10, 18, 12, 28, 16, 24, 12, 30, 18, 26, 14, 22, 10, 20]

function HeroCard({ event }) {
  const left = event?.available_seats
  const percent = event ? Math.round((event.available_seats / event.total_seats) * 100) : 0

  return (
    <motion.div className="relative mx-auto w-full max-w-md pb-12 pl-6" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.2 }}>
      <GlassCard shine className="p-0">
        <div className="flex items-center justify-between px-6 pt-5 text-[11px] font-semibold tracking-[0.22em] text-snow/80">
          <span>NEXORA EVENTS</span>
          <span>ADMIT ONE</span>
        </div>
        <h2 className="px-6 pb-10 pt-8 text-4xl font-extrabold leading-[1.1] tracking-tight text-white">Your next unforgettable night.</h2>
        <div className="perforation mx-6" />
        <div className="flex items-end justify-between px-6 pb-6 pt-5">
          <span className="text-xs font-semibold tracking-[0.2em] text-muted">SEAT</span>
          <div className="flex h-8 items-end gap-1" aria-hidden="true">
            {BAR_HEIGHTS.map((h, i) => <span key={i} className="w-1 rounded-full bg-gradient-to-t from-cobalt to-azure" style={{ height: h }} />)}
          </div>
        </div>
      </GlassCard>

      {/* small box on the corner */}
      <GlassCard className="absolute bottom-0 left-0 w-44 p-4" aria-label="Seats left">
        <p className="text-xs text-snow/80">Seats left</p>
        <p className="font-display text-3xl font-extrabold leading-tight text-white" data-testid="seats-left">{left ?? '--'}</p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-gradient-to-r from-cobalt to-azure" style={{ width: `${percent}%` }} />
        </div>
      </GlassCard>
    </motion.div>
  )
}

/* ---------- Count-up number for the statistics ---------- */
function CountUp({ value }) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const steps = 30
    let i = 0
    const id = setInterval(() => {
      i += 1
      setShown(Math.round((value * i) / steps))
      if (i >= steps) clearInterval(id)
    }, 30)
    return () => clearInterval(id)
  }, [value])
  return <>{shown.toLocaleString('en-IN')}</>
}

const WHY = [
  { icon: ShieldCheck, title: 'Secure by design', text: 'Hashed passwords, JWT sessions and checks on every booking.' },
  { icon: Zap, title: 'No double selling', text: 'Seats are locked while you book, so the last ticket goes to one person only.' },
  { icon: BadgeCheck, title: 'Instant confirmation', text: 'You get an email with your booking details the moment it is confirmed.' },
  { icon: Sparkles, title: 'Easy cancellations', text: 'Change of plans? Cancel before the event starts and the seats are released.' },
]

const TESTIMONIALS = [
  { name: 'Aarav M.', role: 'Concert-goer', text: 'Booked front-section seats in under a minute and the confirmation email arrived instantly.' },
  { name: 'Priya S.', role: 'Event organiser', text: 'Adding seats and watching bookings come in from one dashboard is exactly what we needed.' },
  { name: 'Kabir D.', role: 'Weekend explorer', text: 'The filters make it easy to find something good under my budget on any given weekend.' },
]

export default function Home() {
  const [events, setEvents] = useState(null)
  const [stats, setStats] = useState(null)
  const [email, setEmail] = useState('')
  const [subscribing, setSubscribing] = useState(false)

  useEffect(() => {
    eventService.list({ upcoming: true, ordering: 'date', page_size: 9 }).then((d) => setEvents(d.results)).catch(() => setEvents([]))
    engagementService.stats().then(setStats).catch(() => setStats(null))
  }, [])

  const featured = events?.slice(0, 3) ?? []
  const upcoming = events?.slice(3, 9) ?? []

  const subscribe = async (e) => {
    e.preventDefault()
    setSubscribing(true)
    try {
      const data = await engagementService.subscribe(email)
      toast.success(data.detail)
      setEmail('')
    } catch (error) {
      toast.error(getErrorMessage(error, 'Please enter a valid email address.'))
    } finally {
      setSubscribing(false)
    }
  }

  const statItems = stats && [
    ['Upcoming events', stats.upcoming_events],
    ['Tickets sold', stats.tickets_sold],
    ['Members', stats.members],
    ['Venues', stats.venues],
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      {/* HERO */}
      <section className="grid items-center gap-12 py-16 lg:grid-cols-[1.35fr_1fr] lg:py-24">
        <div>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-sm text-snow/80 backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-vermilion shadow-[0_0_10px_#FF4C2B]" /> Live ticketing for concerts, summits, sport and more
          </motion.p>
          <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} className="hero-title">
            Discover Experiences Beyond Ordinary.
          </motion.h1>
          <p className="mt-6 max-w-xl text-lg text-snow/75">
            Nexora Events brings the best live experiences in India into one place. Search by date, venue and price, pick your seats and get your confirmation by email.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/events" className="btn btn-primary">Explore Events <ArrowRight size={18} /></Link>
            <a href="#upcoming" className="btn btn-ghost">View Upcoming Events</a>
          </div>
        </div>
        <HeroCard event={events?.[0]} />
      </section>

      {/* FEATURED */}
      <section className="py-12" aria-labelledby="featured-title">
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 id="featured-title" className="section-title text-white">Featured events</h2>
          <Link to="/events" className="text-azure hover:underline">See all</Link>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events === null ? [0, 1, 2].map((i) => <EventCardSkeleton key={i} />) : featured.map((e) => <EventCard key={e.id} event={e} />)}
        </div>
        {events && events.length === 0 && <p className="text-muted">No upcoming events yet. Check back soon.</p>}
      </section>

      {/* CATEGORIES */}
      <section className="py-12" aria-labelledby="cat-title">
        <h2 id="cat-title" className="section-title mb-8 text-white">Popular categories</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {CATEGORIES.map((c) => (
            <Link key={c.value} to={`/events?category=${c.value}`}>
              <GlassCard hover className="flex h-28 items-end justify-between p-5">
                <span className="text-2xl font-bold text-white">{categoryLabel(c.value)}</span>
                <ArrowRight size={18} className="text-azure" />
              </GlassCard>
            </Link>
          ))}
        </div>
      </section>

      {/* UPCOMING */}
      <section id="upcoming" className="scroll-mt-28 py-12" aria-labelledby="upcoming-title">
        <h2 id="upcoming-title" className="section-title mb-8 text-white">Upcoming events</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events === null ? [0, 1, 2].map((i) => <EventCardSkeleton key={i} />) : upcoming.map((e) => <EventCard key={e.id} event={e} />)}
        </div>
        <div className="mt-8 text-center"><Link to="/events" className="btn btn-ghost">Browse all events</Link></div>
      </section>

      {/* STATISTICS */}
      {statItems && (
        <section className="py-12" aria-label="Platform statistics">
          <GlassCard shine className="grid grid-cols-2 gap-6 p-8 text-center lg:grid-cols-4">
            {statItems.map(([label, value]) => (
              <div key={label}>
                <p className="price font-display text-5xl font-extrabold"><CountUp value={value} /></p>
                <p className="mt-1 text-sm text-muted">{label}</p>
              </div>
            ))}
          </GlassCard>
        </section>
      )}

      {/* WHY CHOOSE US */}
      <section className="py-12" aria-labelledby="why-title">
        <h2 id="why-title" className="section-title mb-8 text-white">Why choose Nexora</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {WHY.map(({ icon: Icon, title, text }) => (
            <GlassCard key={title} hover className="p-6">
              <Icon className="mb-4 text-azure" size={28} />
              <h3 className="text-2xl font-bold text-white">{title}</h3>
              <p className="mt-2 text-sm text-muted">{text}</p>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="py-12" aria-labelledby="testi-title">
        <h2 id="testi-title" className="section-title mb-8 text-white">What people say</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <GlassCard key={t.name} className="p-6">
              <Quote className="mb-3 text-vermilion" size={24} />
              <p className="text-snow/85">{t.text}</p>
              <p className="mt-5 font-semibold text-white">{t.name}</p>
              <p className="text-sm text-muted">{t.role}</p>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="py-12" aria-labelledby="news-title">
        <GlassCard shine className="grid items-center gap-6 p-8 md:grid-cols-2 md:p-12">
          <div>
            <h2 id="news-title" className="section-title text-white">Never miss a night out</h2>
            <p className="mt-3 text-muted">New events and early seat alerts, straight to your inbox.</p>
          </div>
          <form onSubmit={subscribe} className="flex flex-col gap-3 sm:flex-row">
            <label htmlFor="newsletter-email" className="sr-only">Email address</label>
            <input id="newsletter-email" type="email" required className="input" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            <button className="btn btn-primary shrink-0" disabled={subscribing}><Mail size={17} /> {subscribing ? 'Subscribing...' : 'Subscribe'}</button>
          </form>
        </GlassCard>
      </section>
    </div>
  )
}
