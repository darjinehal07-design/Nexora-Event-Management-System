import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { UserPlus } from 'lucide-react'
import Field from '../components/Field'
import GlassCard from '../components/GlassCard'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage, getFieldErrors } from '../utils/format'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateRegister(form) {
  const e = {}
  if (!form.full_name.trim()) e.full_name = 'Enter your full name.'
  if (!form.username.trim()) e.username = 'Choose a username.'
  else if (!/^[\w.@+-]+$/.test(form.username)) e.username = 'Use only letters, numbers and . @ + - _'
  if (!EMAIL_PATTERN.test(form.email)) e.email = 'Enter a valid email address.'
  if (form.phone.trim() && !/^\+?[0-9\s\-()]{8,16}$/.test(form.phone.trim())) e.phone = 'Enter a valid phone number, for example 9876543210.'
  if (form.password.length < 8) e.password = 'Use at least 8 characters.'
  else if (/^\d+$/.test(form.password)) e.password = 'Password cannot be only numbers.'
  if (form.confirm_password !== form.password) e.confirm_password = 'Passwords do not match.'
  return e
}

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ full_name: '', username: '', email: '', phone: '', password: '', confirm_password: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    const found = validateRegister(form)
    setErrors(found)
    if (Object.keys(found).length) return

    setLoading(true)
    try {
      const user = await register({ ...form, full_name: form.full_name.trim(), username: form.username.trim(), email: form.email.trim(), phone: form.phone.trim() })
      toast.success('Account created. Welcome to Nexora Events!')
      navigate(user.is_staff ? '/admin' : '/my-bookings', { replace: true })
    } catch (error) {
      const serverErrors = getFieldErrors(error)     // e.g. "username already taken"
      if (Object.keys(serverErrors).length) setErrors(serverErrors)
      toast.error(getErrorMessage(error, 'Could not create your account.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="mx-auto flex min-h-[70vh] max-w-lg items-center px-4 py-10">
      <GlassCard shine className="w-full p-7 sm:p-9">
        <h1 className="text-4xl font-extrabold tracking-tight text-white">Create account</h1>
        <p className="mt-2 text-muted">Join Nexora Events and start booking in minutes.</p>

        <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
          <Field label="Full name" name="full_name" value={form.full_name} onChange={handleChange} error={errors.full_name} autoComplete="name" />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Username" name="username" value={form.username} onChange={handleChange} error={errors.username} autoComplete="username" />
            <Field label="Email" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} autoComplete="email" />
          </div>
          <Field label="Phone number (optional)" name="phone" type="tel" value={form.phone} onChange={handleChange} error={errors.phone} autoComplete="tel" placeholder="9876543210" hint="Optional. Lets you receive login codes by SMS." />
          <Field label="Password" name="password" type="password" value={form.password} onChange={handleChange} error={errors.password} autoComplete="new-password" hint="At least 8 characters, not too common." />
          <Field label="Confirm password" name="confirm_password" type="password" value={form.confirm_password} onChange={handleChange} error={errors.confirm_password} autoComplete="new-password" />
          <button type="submit" className="btn btn-primary w-full" disabled={loading}>
            <UserPlus size={18} /> {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          Already registered? <Link to="/login" className="font-semibold text-azure hover:underline">Log in</Link>
        </p>
      </GlassCard>
    </section>
  )
}
