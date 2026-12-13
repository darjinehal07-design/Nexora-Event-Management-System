import { useState } from 'react'
import toast from 'react-hot-toast'
import { Mail, MapPin, Send } from 'lucide-react'
import Field from '../components/Field'
import GlassCard from '../components/GlassCard'
import { engagementService } from '../services/engagementService'
import { getErrorMessage, getFieldErrors } from '../utils/format'

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '' })
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    const found = {}
    if (!form.name.trim()) found.name = 'Enter your name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) found.email = 'Enter a valid email address.'
    if (form.message.trim().length < 10) found.message = 'Write at least 10 characters.'
    setErrors(found)
    if (Object.keys(found).length) return

    setSending(true)
    try {
      const data = await engagementService.contact(form)
      toast.success(data.detail, { duration: 5000 })
      setForm({ name: '', email: '', message: '' })
    } catch (err) {
      setErrors(getFieldErrors(err))
      toast.error(getErrorMessage(err, 'Could not send your message.'))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <h1 className="section-title text-white" style={{ fontSize: 'clamp(2rem, 4.6vw, 3.3rem)' }}>Contact us</h1>
      <p className="mt-2 text-muted">Questions about a booking or hosting an event? Send us a message.</p>
      <div className="mt-8 grid gap-6 md:grid-cols-[1fr_1.4fr]">
        <GlassCard className="space-y-5 p-6">
          <p className="flex items-start gap-3"><Mail className="mt-0.5 text-azure" size={20} /><span><span className="block font-semibold text-white">Email</span><span className="text-muted">Replies within one working day</span></span></p>
          <p className="flex items-start gap-3"><MapPin className="mt-0.5 text-azure" size={20} /><span><span className="block font-semibold text-white">Office</span><span className="text-muted">Ahmedabad, Gujarat, India</span></span></p>
        </GlassCard>
        <GlassCard shine className="p-6 sm:p-8">
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <Field label="Your name" name="name" value={form.name} onChange={handleChange} error={errors.name} />
            <Field label="Email" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} />
            <Field label="Message" name="message" as="textarea" rows={5} value={form.message} onChange={handleChange} error={errors.message} />
            <button className="btn btn-primary w-full" disabled={sending}><Send size={17} /> {sending ? 'Sending...' : 'Send message'}</button>
          </form>
        </GlassCard>
      </div>
    </div>
  )
}
