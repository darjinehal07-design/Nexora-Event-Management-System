import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { CalendarDays, Clock, Hash, MapPin, Minus, Plus, Ticket } from 'lucide-react'
import BookingSuccessModal from '../components/BookingSuccessModal'
import GlassCard from '../components/GlassCard'
import Poster from '../components/Poster'
import { useAuth } from '../context/AuthContext'
import { eventService } from '../services/eventService'
import { categoryLabel } from '../utils/constants'
import { formatCurrency, formatDate, formatTime, getErrorMessage } from '../utils/format'

const MAX_PER_BOOKING = 10

export default function EventDetails() {
  const { id } = useParams()
  const location = useLocation()
  const { isAuthenticated, user } = useAuth()
  const [event, setEvent] = useState(null)
  const [error, setError] = useState('')
  const [tickets, setTickets] = useState(1)
  const [booking, setBooking] = useState(false)
  const [confirmed, setConfirmed] = useState(null)   // the booking shown in the confirmation pop-up

  const load = useCallback(() => {
    eventService.get(id).then(setEvent).catch((err) => setError(err.response?.status === 404 ? 'This event could not be found.' : getErrorMessage(err)))
  }, [id])
  useEffect(() => { load() }, [load])

  if (error) {
    return <div className="mx-auto max-w-xl px-4 py-24 text-center"><h1 className="text-5xl font-bold text-white">Event not found</h1><p className="mt-3 text-muted">{error}</p><Link to="/events" className="btn btn-primary mt-6">Back to events</Link></div>
  }
  if (!event) {
    return <div className="mx-auto max-w-6xl px-4 py-10"><div className="skeleton h-[420px] w-full" /></div>
  }

  const maxTickets = Math.max(1, Math.min(MAX_PER_BOOKING, event.available_seats))
  const total = Number(event.ticket_price) * tickets

  // Why can't the user book? (null = they can)
  let blockedReason = null
  if (event.has_started) blockedReason = 'This event has already started.'
  else if (event.is_sold_out) blockedReason = 'This event is sold out.'
  else if (!isAuthenticated) blockedReason = 'Log in to book tickets.'

  const changeTickets = (value) => setTickets(Math.min(maxTickets, Math.max(1, Number(value) || 1)))

  const handleBook = async () => {
    setBooking(true)
    try {
      const result = await eventService.book(event.id, tickets)
      setConfirmed(result)   // opens the "Your booking is confirmed" pop-up (stays until closed)
      setTickets(1)
      load()   // refresh the seat count
    } catch (err) {
      toast.error(getErrorMessage(err, 'Booking failed.'), { duration: 6000 })
      load()
    } finally {
      setBooking(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link to="/events" className="mb-6 inline-block text-sm text-azure hover:underline">&larr; All events</Link>
      <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <GlassCard className="overflow-hidden"><div className="aspect-[16/10]"><Poster event={event} /></div></GlassCard>
          <h2 className="mt-8 text-3xl font-bold text-white">About this event</h2>
          <p className="mt-3 whitespace-pre-line leading-relaxed text-snow/80">{event.description}</p>
        </div>

        <div>
          <GlassCard shine className="p-6 sm:p-8 lg:sticky lg:top-28">
            <span className="badge badge-azure">{categoryLabel(event.category)}</span>
            <h1 className="mt-3 text-4xl font-extrabold leading-tight tracking-tight text-white">{event.name}</h1>

            <ul className="mt-6 space-y-3 text-snow/85">
              <li className="flex items-center gap-3"><CalendarDays size={18} className="text-azure" /> {formatDate(event.date)}</li>
              <li className="flex items-center gap-3"><Clock size={18} className="text-azure" /> {formatTime(event.time)}</li>
              <li className="flex items-center gap-3"><MapPin size={18} className="text-azure" /> {event.venue}</li>
              <li className="flex items-center gap-3"><Ticket size={18} className="text-azure" /> {event.available_seats} of {event.total_seats} seats available</li>
              <li className="flex items-center gap-3"><Hash size={18} className="text-azure" /> Event code <span className="font-mono">{event.event_code}</span></li>
            </ul>

            <div className="mt-6 border-t border-white/10 pt-6">
              <p className="text-sm text-muted">Price per ticket</p>
              <p className="price text-4xl">{formatCurrency(event.ticket_price)}</p>

              <p className="mb-2 mt-6 text-sm text-muted">Number of tickets</p>
              <div className="flex items-center gap-3">
                <button className="btn btn-ghost btn-sm" onClick={() => changeTickets(tickets - 1)} disabled={tickets <= 1} aria-label="Fewer tickets"><Minus size={16} /></button>
                <input aria-label="Number of tickets" type="number" min="1" max={maxTickets} value={tickets} onChange={(e) => changeTickets(e.target.value)} className="input !w-20 text-center" disabled={event.has_started || event.is_sold_out} />
                <button className="btn btn-ghost btn-sm" onClick={() => changeTickets(tickets + 1)} disabled={tickets >= maxTickets} aria-label="More tickets"><Plus size={16} /></button>
              </div>

              <div className="mt-6 flex items-baseline justify-between">
                <span className="text-muted">Total</span>
                <span className="price text-3xl" data-testid="total-price">{formatCurrency(total)}</span>
              </div>

              <button className="btn btn-primary mt-5 w-full" disabled={Boolean(blockedReason) || booking} onClick={handleBook}>
                {booking ? 'Booking...' : 'Book Now'}
              </button>
              {blockedReason && (
                <p className="mt-3 text-center text-sm text-[#ff9a85]" role="status">
                  {blockedReason}{' '}
                  {!isAuthenticated && !event.has_started && !event.is_sold_out && (
                    <Link to="/login" state={{ from: location.pathname }} className="font-semibold text-azure underline">Log in</Link>
                  )}
                </p>
              )}
            </div>
          </GlassCard>
        </div>
      </div>
      <BookingSuccessModal booking={confirmed} email={user?.email} onClose={() => setConfirmed(null)} />
    </div>
  )
}
