import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { CalendarDays, MapPin, TicketX } from 'lucide-react'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import GlassCard from '../components/GlassCard'
import { bookingService } from '../services/bookingService'
import { formatCurrency, formatDate, formatDateTime, formatTime, getErrorMessage } from '../utils/format'

const TABS = [
  { value: 'all', label: 'All' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'cancelled', label: 'Cancelled' },
]

export default function MyBookings() {
  const [bookings, setBookings] = useState(null)
  const [tab, setTab] = useState('all')
  const [toCancel, setToCancel] = useState(null)
  const [cancelling, setCancelling] = useState(false)

  const load = useCallback(() => {
    bookingService.mine().then(setBookings).catch((err) => { toast.error(getErrorMessage(err, 'Could not load your bookings.')); setBookings([]) })
  }, [])
  useEffect(() => { load() }, [load])

  const confirmCancel = async () => {
    setCancelling(true)
    try {
      await bookingService.cancel(toCancel.id)
      toast.success(`Booking #${toCancel.id} cancelled. Your seats were released.`, { duration: 5000 })
      setToCancel(null)
      load()
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not cancel this booking.'))
      setToCancel(null)
      load()
    } finally {
      setCancelling(false)
    }
  }

  const visible = (bookings ?? []).filter((b) => tab === 'all' || b.status === tab)

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="section-title text-white" style={{ fontSize: 'clamp(2rem, 4.6vw, 3.3rem)' }}>My bookings</h1>
      <p className="mt-2 text-muted">Your full booking history, newest first.</p>

      <div className="mb-6 mt-6 flex gap-2" role="tablist">
        {TABS.map((t) => (
          <button key={t.value} role="tab" aria-selected={tab === t.value} onClick={() => setTab(t.value)}
            className={`rounded-full border px-4 py-1.5 text-sm transition ${tab === t.value ? 'border-azure bg-cobalt text-white' : 'border-white/15 bg-white/5 text-snow/80 hover:border-azure/60'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {bookings === null ? (
        <div className="space-y-4">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-40" />)}</div>
      ) : visible.length === 0 ? (
        <EmptyState icon={TicketX} title="No bookings here yet" message="When you book an event it will show up here, with its status and cancellation options."
          action={<Link to="/events" className="btn btn-primary">Find an event</Link>} />
      ) : (
        <ul className="space-y-4">
          {visible.map((b) => (
            <li key={b.id}>
              <GlassCard hover className="p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-muted">Booking #{b.id}</p>
                    <Link to={`/events/${b.event_id}`} className="text-3xl font-bold text-white hover:text-azure">{b.event_name}</Link>
                  </div>
                  <span className={`badge ${b.status === 'confirmed' ? 'badge-ok' : 'badge-hot'}`}>{b.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}</span>
                </div>

                <div className="mt-4 grid gap-3 text-sm text-snow/85 sm:grid-cols-2 lg:grid-cols-4">
                  <p className="flex items-center gap-2"><CalendarDays size={15} className="text-azure" /> {formatDate(b.event_date)}, {formatTime(b.event_time)}</p>
                  <p className="flex items-center gap-2"><MapPin size={15} className="text-azure" /> {b.venue}</p>
                  <p>{b.tickets} ticket{b.tickets > 1 ? 's' : ''} &times; {formatCurrency(b.price_per_ticket)}</p>
                  <p>Total <span className="price">{formatCurrency(b.total_price)}</span></p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                  <p className="text-xs text-muted">Booked on {formatDateTime(b.booking_date)}</p>
                  {b.can_cancel && <button className="btn btn-danger btn-sm" onClick={() => setToCancel(b)}>Cancel booking</button>}
                </div>
              </GlassCard>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(toCancel)}
        title="Cancel this booking?"
        message={toCancel && `You are about to cancel ${toCancel.tickets} ticket${toCancel.tickets > 1 ? 's' : ''} for ${toCancel.event_name}. The seats will be released and this cannot be undone.`}
        confirmLabel="Yes, cancel booking"
        danger
        loading={cancelling}
        onConfirm={confirmCancel}
        onCancel={() => setToCancel(null)}
      />
    </div>
  )
}
