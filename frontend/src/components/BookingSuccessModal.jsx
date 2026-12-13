import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CalendarDays, CheckCircle2, MapPin } from 'lucide-react'
import { formatCurrency, formatDate, formatTime } from '../utils/format'
import Modal from './Modal'

// The "Your booking is confirmed" pop-up. It stays until the user closes it (Esc, X, Done).
export default function BookingSuccessModal({ booking, email, onClose }) {
  const emailNote = {
    sent: `A confirmation email has been sent to ${email}.`,
    console: 'Email is in demo mode: add your Gmail details in backend/.env to receive real emails.',
    failed: 'We could not send the confirmation email. Your booking is still confirmed.',
  }[booking?.email_status] ?? `A confirmation email is on its way to ${email}.`

  return (
    <Modal open={Boolean(booking)} onClose={onClose} title="Your booking is confirmed">
      {booking && (
        <div>
          <motion.div initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}
            className="mb-4 flex items-center gap-3 text-azure">
            <CheckCircle2 size={44} />
            <span className="text-sm text-snow/80">Booking <span className="font-mono text-white">#{booking.id}</span></span>
          </motion.div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-xl font-bold text-white">{booking.event_name}</p>
            <p className="mt-2 flex items-center gap-2 text-sm text-snow/80"><CalendarDays size={15} className="text-azure" /> {formatDate(booking.event_date)}, {formatTime(booking.event_time)}</p>
            <p className="mt-1 flex items-center gap-2 text-sm text-snow/80"><MapPin size={15} className="text-azure" /> {booking.venue}</p>
            <div className="mt-3 flex items-end justify-between border-t border-white/10 pt-3">
              <span className="text-sm text-muted">{booking.tickets} ticket{booking.tickets > 1 ? 's' : ''} &times; {formatCurrency(booking.price_per_ticket)}</span>
              <span className="price text-2xl">{formatCurrency(booking.total_price)}</span>
            </div>
          </div>

          <p className="mt-4 text-sm text-snow/80" role="status">{emailNote}</p>
          <div className="mt-6 flex justify-end gap-3">
            <button className="btn btn-ghost" onClick={onClose}>Done</button>
            <Link to="/my-bookings" className="btn btn-primary">View my bookings</Link>
          </div>
        </div>
      )}
    </Modal>
  )
}
