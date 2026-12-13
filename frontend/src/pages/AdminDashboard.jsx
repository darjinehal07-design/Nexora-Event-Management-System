import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Armchair, CalendarRange, Pencil, Plus, Receipt, Ticket, Trash2 } from 'lucide-react'
import ConfirmDialog from '../components/ConfirmDialog'
import EventFormModal from '../components/EventFormModal'
import Field from '../components/Field'
import GlassCard from '../components/GlassCard'
import Modal from '../components/Modal'
import { bookingService } from '../services/bookingService'
import { eventService } from '../services/eventService'
import { formatCurrency, formatDate, formatDateTime, formatTime, getErrorMessage } from '../utils/format'

function StatCard({ icon: Icon, label, value, accent }) {
  return (
    <GlassCard hover className="flex items-center gap-4 p-5">
      <span className="grid h-12 w-12 place-items-center rounded-xl bg-cobalt/30 text-azure"><Icon size={22} /></span>
      <div>
        <p className={`font-display text-4xl font-bold leading-none ${accent ? 'text-vermilion' : 'text-white'}`}>{value}</p>
        <p className="mt-1 text-sm text-muted">{label}</p>
      </div>
    </GlassCard>
  )
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [events, setEvents] = useState(null)
  const [bookings, setBookings] = useState(null)
  const [formEvent, setFormEvent] = useState(undefined)   // undefined = closed, null = create, object = edit
  const [seatEvent, setSeatEvent] = useState(null)
  const [seats, setSeats] = useState('')
  const [seatError, setSeatError] = useState('')
  const [toDelete, setToDelete] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    bookingService.stats().then(setStats).catch((e) => toast.error(getErrorMessage(e)))
    eventService.list({ page_size: 100, ordering: '-date' }).then((d) => setEvents(d.results)).catch((e) => { toast.error(getErrorMessage(e)); setEvents([]) })
    bookingService.all().then(setBookings).catch(() => setBookings([]))
  }, [])
  useEffect(() => { load() }, [load])

  // Totals use confirmed bookings only (cancelled ones are shown but not counted).
  const paid = (bookings ?? []).filter((b) => b.status === 'confirmed')
  const paidTotal = paid.reduce((sum, b) => sum + Number(b.total_price), 0)
  const paidTickets = paid.reduce((sum, b) => sum + b.tickets, 0)
  const customerRows = Object.values(
    paid.reduce((acc, b) => {
      const row = (acc[b.customer_email] ??= { name: b.customer_name, username: b.customer_username, email: b.customer_email, bookings: 0, tickets: 0, total: 0 })
      row.bookings += 1; row.tickets += b.tickets; row.total += Number(b.total_price)
      return acc
    }, {}),
  ).sort((a, b) => b.total - a.total)

  const saveSeats = async (e) => {
    e.preventDefault()
    if (!/^[0-9]+$/.test(seats) || Number(seats) < 1) { setSeatError('Enter a whole number of seats (1 or more).'); return }
    setBusy(true)
    try {
      await eventService.addSeats(seatEvent.id, Number(seats))
      toast.success(`${seats} seats added to ${seatEvent.name}.`)
      setSeatEvent(null); setSeats(''); setSeatError(''); load()
    } catch (err) {
      setSeatError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const confirmDelete = async () => {
    setBusy(true)
    try {
      await eventService.remove(toDelete.id)
      toast.success('Event deleted.')
      load()
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete this event.'), { duration: 6000 })
    } finally {
      setBusy(false); setToDelete(null)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="section-title text-white" style={{ fontSize: 'clamp(2rem, 4.6vw, 3.3rem)' }}>Admin dashboard</h1>
          <p className="mt-2 text-muted">Manage events, seats and bookings.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setFormEvent(null)}><Plus size={18} /> Create event</button>
      </div>

      {/* STATS */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5" aria-label="Statistics">
        {stats ? (
          <>
            <StatCard icon={CalendarRange} label="Total events" value={stats.total_events} />
            <StatCard icon={Receipt} label="Total bookings" value={stats.total_bookings} />
            <StatCard icon={Ticket} label="Tickets sold" value={stats.tickets_sold} />
            <StatCard icon={Armchair} label="Available seats" value={stats.available_seats} />
            <StatCard icon={Receipt} label="Revenue" value={formatCurrency(stats.revenue)} accent />
          </>
        ) : [0, 1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-24" />)}
      </section>

      {/* EVENTS TABLE */}
      <section className="mt-12" aria-labelledby="events-heading">
        <h2 id="events-heading" className="mb-4 text-4xl font-bold text-white">Events</h2>
        <GlassCard className="overflow-hidden bg-ink-2/60">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="border-b border-white/10 text-muted">
                <tr>{['Code', 'Event', 'Date & time', 'Venue', 'Price', 'Seats left', 'Actions'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
              </thead>
              <tbody>
                {events === null && <tr><td colSpan="7" className="px-4 py-8 text-center text-muted">Loading events...</td></tr>}
                {events?.length === 0 && <tr><td colSpan="7" className="px-4 py-8 text-center text-muted">No events yet. Create your first one.</td></tr>}
                {events?.map((ev) => (
                  <tr key={ev.id} className="border-b border-white/5 hover:bg-white/5">
                    <td className="px-4 py-3 font-mono text-xs">{ev.event_code}</td>
                    <td className="px-4 py-3 font-semibold text-white">{ev.name}{ev.has_started && <span className="badge ml-2">Started</span>}</td>
                    <td className="px-4 py-3">{formatDate(ev.date)}<br /><span className="text-muted">{formatTime(ev.time)}</span></td>
                    <td className="px-4 py-3">{ev.venue}</td>
                    <td className="px-4 py-3 price">{formatCurrency(ev.ticket_price)}</td>
                    <td className="px-4 py-3">{ev.available_seats} / {ev.total_seats}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button className="btn btn-ghost btn-sm" onClick={() => setSeatEvent(ev)} aria-label={`Add seats to ${ev.name}`}><Armchair size={14} /> Seats</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => setFormEvent(ev)} aria-label={`Edit ${ev.name}`}><Pencil size={14} /></button>
                        <button className="btn btn-danger btn-sm" onClick={() => setToDelete(ev)} aria-label={`Delete ${ev.name}`}><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </section>

      {/* BOOKINGS: who paid how much, for how many tickets, for which event */}
      <section className="mt-12" aria-labelledby="bookings-heading">
        <h2 id="bookings-heading" className="mb-1 text-4xl font-bold text-white">Bookings and payments</h2>
        <p className="mb-4 text-sm text-muted">Every booking with the customer, event, tickets and amount paid. Cancelled bookings are not counted in the totals.</p>

        <div className="mb-4 grid gap-4 sm:grid-cols-3">
          <StatCard icon={Receipt} label="Total amount received" value={formatCurrency(paidTotal)} accent />
          <StatCard icon={Ticket} label="Tickets paid for" value={paidTickets} />
          <StatCard icon={Receipt} label="Paying customers" value={customerRows.length} />
        </div>

        <GlassCard className="overflow-hidden bg-ink-2/60">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead className="border-b border-white/10 text-muted">
                <tr>{['Booking', 'Customer', 'Event', 'Tickets', 'Price / ticket', 'Amount paid', 'Booked on', 'Status'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
              </thead>
              <tbody>
                {bookings === null && <tr><td colSpan="8" className="px-4 py-8 text-center text-muted">Loading bookings...</td></tr>}
                {bookings?.length === 0 && <tr><td colSpan="8" className="px-4 py-8 text-center text-muted">No bookings yet.</td></tr>}
                {bookings?.map((b) => (
                  <tr key={b.id} className="border-b border-white/5 hover:bg-white/5">
                    <td className="px-4 py-3 font-mono text-xs">#{b.id}</td>
                    <td className="px-4 py-3"><span className="font-semibold text-white">{b.customer_name}</span> <span className="text-muted">@{b.customer_username}</span><br /><span className="text-muted">{b.customer_email}</span></td>
                    <td className="px-4 py-3"><span className="text-white">{b.event_name}</span><br /><span className="font-mono text-xs text-muted">{b.event_code}</span> <span className="text-muted">&middot; {formatDate(b.event_date)}</span></td>
                    <td className="px-4 py-3">{b.tickets}</td>
                    <td className="px-4 py-3">{formatCurrency(b.price_per_ticket)}</td>
                    <td className={`px-4 py-3 price ${b.status === 'cancelled' ? 'line-through opacity-50' : ''}`}>{formatCurrency(b.total_price)}</td>
                    <td className="px-4 py-3 text-muted">{formatDateTime(b.booking_date)}</td>
                    <td className="px-4 py-3"><span className={`badge ${b.status === 'confirmed' ? 'badge-ok' : 'badge-hot'}`}>{b.status}</span></td>
                  </tr>
                ))}
              </tbody>
              {bookings?.length > 0 && (
                <tfoot className="border-t border-white/15 bg-white/5 font-semibold">
                  <tr>
                    <td className="px-4 py-3" colSpan="3">Total (confirmed bookings)</td>
                    <td className="px-4 py-3">{paidTickets}</td>
                    <td className="px-4 py-3" />
                    <td className="px-4 py-3 price" data-testid="paid-total">{formatCurrency(paidTotal)}</td>
                    <td className="px-4 py-3" colSpan="2" />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </GlassCard>

        <h3 className="mb-3 mt-10 text-3xl font-bold text-white">Payments by customer</h3>
        <GlassCard className="overflow-hidden bg-ink-2/60">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-white/10 text-muted">
                <tr>{['Customer', 'Email', 'Bookings', 'Tickets', 'Total paid'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
              </thead>
              <tbody>
                {customerRows.length === 0 && <tr><td colSpan="5" className="px-4 py-8 text-center text-muted">No payments yet.</td></tr>}
                {customerRows.map((c) => (
                  <tr key={c.email} className="border-b border-white/5 hover:bg-white/5">
                    <td className="px-4 py-3 font-semibold text-white">{c.name} <span className="font-normal text-muted">@{c.username}</span></td>
                    <td className="px-4 py-3 text-muted">{c.email}</td>
                    <td className="px-4 py-3">{c.bookings}</td>
                    <td className="px-4 py-3">{c.tickets}</td>
                    <td className="px-4 py-3 price">{formatCurrency(c.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </section>

      {/* DIALOGS */}
      <EventFormModal open={formEvent !== undefined} event={formEvent} onClose={() => setFormEvent(undefined)} onSaved={() => { setFormEvent(undefined); load() }} />

      <Modal open={Boolean(seatEvent)} onClose={() => { setSeatEvent(null); setSeatError('') }} title="Add seats">
        <form onSubmit={saveSeats} noValidate className="space-y-4">
          <p className="text-snow/80">{seatEvent && `${seatEvent.name} currently has ${seatEvent.available_seats} of ${seatEvent.total_seats} seats available.`}</p>
          <Field label="Seats to add" name="seats" type="number" min="1" value={seats} onChange={(e) => setSeats(e.target.value)} error={seatError} />
          <div className="flex justify-end gap-3">
            <button type="button" className="btn btn-ghost" onClick={() => setSeatEvent(null)}>Cancel</button>
            <button className="btn btn-primary" disabled={busy}>{busy ? 'Adding...' : 'Add seats'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(toDelete)} title="Delete this event?" danger loading={busy} confirmLabel="Delete event" cancelLabel="Cancel"
        message={toDelete && `"${toDelete.name}" will be permanently removed. Events that already have bookings cannot be deleted.`}
        onConfirm={confirmDelete} onCancel={() => setToDelete(null)} />
    </div>
  )
}
