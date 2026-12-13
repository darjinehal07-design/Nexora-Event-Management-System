import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { CATEGORIES } from '../utils/constants'
import { eventService } from '../services/eventService'
import { getErrorMessage, getFieldErrors } from '../utils/format'
import Field from './Field'
import Modal from './Modal'

const EMPTY = { event_code: '', name: '', description: '', venue: '', category: 'music', date: '', time: '', ticket_price: '', total_seats: '' }

export function validateEvent(form) {
  const e = {}
  if (!form.event_code.trim()) e.event_code = 'Enter a unique event code.'
  if (!form.name.trim()) e.name = 'Enter the event name.'
  if (!form.description.trim()) e.description = 'Enter a description.'
  if (!form.venue.trim()) e.venue = 'Enter the venue.'
  if (!form.date) e.date = 'Choose a date.'
  if (!form.time) e.time = 'Choose a time.'
  if (form.ticket_price === '' || Number(form.ticket_price) < 0) e.ticket_price = 'Enter a price of 0 or more.'
  if (!/^[0-9]+$/.test(String(form.total_seats)) || Number(form.total_seats) < 1) e.total_seats = 'Enter a whole number of seats (1 or more).'
  return e
}

// Create (event = null) or edit (event = existing event) in one form.
export default function EventFormModal({ open, event, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY)
  const [poster, setPoster] = useState(null)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const editing = Boolean(event)

  useEffect(() => {
    if (!open) return
    setErrors({})
    setPoster(null)
    setForm(event ? {
      event_code: event.event_code, name: event.name, description: event.description, venue: event.venue, category: event.category,
      date: event.date, time: event.time.slice(0, 5), ticket_price: event.ticket_price, total_seats: event.total_seats,
    } : EMPTY)
  }, [open, event])

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    const found = validateEvent(form)
    setErrors(found)
    if (Object.keys(found).length) return

    const data = new FormData()
    Object.entries(form).forEach(([key, value]) => data.append(key, value))
    if (poster) data.append('poster', poster)

    setSaving(true)
    try {
      if (editing) await eventService.update(event.id, data)
      else await eventService.create(data)
      toast.success(editing ? 'Event updated.' : 'Event created.')
      onSaved()
    } catch (err) {
      setErrors(getFieldErrors(err))
      toast.error(getErrorMessage(err, 'Could not save the event.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit event' : 'Create event'} wide>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Event code" name="event_code" value={form.event_code} onChange={handleChange} error={errors.event_code} placeholder="NX-MUS-20" />
          <Field label="Category" name="category" as="select" value={form.category} onChange={handleChange} error={errors.category}>
            {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </Field>
        </div>
        <Field label="Event name" name="name" value={form.name} onChange={handleChange} error={errors.name} />
        <Field label="Description" name="description" as="textarea" rows={3} value={form.description} onChange={handleChange} error={errors.description} />
        <Field label="Venue" name="venue" value={form.venue} onChange={handleChange} error={errors.venue} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date" name="date" type="date" value={form.date} onChange={handleChange} error={errors.date} />
          <Field label="Time" name="time" type="time" value={form.time} onChange={handleChange} error={errors.time} />
          <Field label="Ticket price (INR)" name="ticket_price" type="number" min="0" step="0.01" value={form.ticket_price} onChange={handleChange} error={errors.ticket_price} />
          <Field label="Total seats" name="total_seats" type="number" min="1" value={form.total_seats} onChange={handleChange} error={errors.total_seats}
            hint={editing ? 'Seats already booked are kept.' : undefined} />
        </div>
        <div>
          <label htmlFor="poster" className="mb-1.5 block text-sm font-medium text-snow/90">Poster image {editing && '(leave empty to keep current)'}</label>
          <input id="poster" type="file" accept="image/*" className="input file:mr-3 file:rounded-lg file:border-0 file:bg-cobalt file:px-3 file:py-1 file:text-white" onChange={(e) => setPoster(e.target.files[0] || null)} />
          {errors.poster && <p className="field-error">{errors.poster}</p>}
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save changes' : 'Create event'}</button>
        </div>
      </form>
    </Modal>
  )
}
