import { Link, useNavigate } from 'react-router-dom'
import { CalendarDays, Clock, MapPin, Ticket } from 'lucide-react'
import { categoryLabel } from '../utils/constants'
import { formatCurrency, formatDate, formatTime } from '../utils/format'
import GlassCard from './GlassCard'
import Poster from './Poster'

export default function EventCard({ event }) {
  const navigate = useNavigate()
  const closed = event.has_started
  const soldOut = event.is_sold_out
  const fewLeft = !soldOut && event.available_seats <= 10

  return (
    <GlassCard
      as="article"
      hover
      className="group flex h-full cursor-pointer flex-col overflow-hidden"
      // Clicking anywhere on the card opens the details page (buttons and links keep their own behaviour).
      onClick={(e) => { if (!e.target.closest('a, button')) navigate(`/events/${event.id}`) }}
    >
      <div className="relative aspect-[16/10] overflow-hidden">
        <div className="h-full w-full transition-transform duration-700 group-hover:scale-110">
          <Poster event={event} />
        </div>
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink-2/90 to-transparent" />
        <span className="badge badge-azure absolute left-3 top-3">{categoryLabel(event.category)}</span>
        <span className="badge absolute right-3 top-3 font-mono text-[11px]">{event.event_code}</span>
        {soldOut && <span className="badge badge-hot absolute bottom-3 left-3">Sold out</span>}
        {!soldOut && fewLeft && <span className="badge badge-hot absolute bottom-3 left-3">Only {event.available_seats} left</span>}
        {closed && <span className="badge absolute bottom-3 left-3">Started</span>}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-xl font-bold leading-snug text-white transition-colors group-hover:text-azure">
          <Link to={`/events/${event.id}`} className="focus-visible:underline">{event.name}</Link>
        </h3>
        <ul className="mt-3 space-y-1.5 text-sm text-snow/80">
          <li className="flex items-center gap-2"><CalendarDays size={15} className="text-azure" /> {formatDate(event.date)}</li>
          <li className="flex items-center gap-2"><Clock size={15} className="text-azure" /> {formatTime(event.time)}</li>
          <li className="flex items-center gap-2"><MapPin size={15} className="text-azure" /> {event.venue}</li>
          <li className="flex items-center gap-2"><Ticket size={15} className="text-azure" /> {event.available_seats} of {event.total_seats} seats available</li>
        </ul>

        <div className="mt-4 flex items-end justify-between">
          <div>
            <p className="text-xs text-muted">Ticket price</p>
            <p className="price text-2xl">{formatCurrency(event.ticket_price)}</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <Link to={`/events/${event.id}`} className="btn btn-ghost btn-sm">View Details</Link>
          <Link
            to={`/events/${event.id}`}
            className="btn btn-primary btn-sm"
            aria-disabled={closed || soldOut}
            onClick={(e) => (closed || soldOut) && e.preventDefault()}
          >
            Book Tickets
          </Link>
        </div>
      </div>
    </GlassCard>
  )
}
