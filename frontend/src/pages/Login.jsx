import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { LogIn, Mail, ShieldCheck, Smartphone } from 'lucide-react'
import Field from '../components/Field'
import GlassCard from '../components/GlassCard'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage } from '../utils/format'

const CHANNELS = [
  { value: 'email', label: 'Email', icon: Mail },
  { value: 'phone', label: 'Phone (SMS)', icon: Smartphone },
]

export default function Login() {
  const { login, verifyOtp, resendOtp } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ login: '', password: '', channel: 'email' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [otp, setOtp] = useState(null)        // set after step 1: { challenge, channel, destination, resend_in }
  const [code, setCode] = useState('')
  const [cooldown, setCooldown] = useState(0)

  // Count down the "resend code" timer.
  useEffect(() => {
    if (cooldown <= 0) return
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(id)
  }, [cooldown])

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const finish = (user) => {
    toast.success(`Welcome back, ${user.full_name || user.username}!`)
    // Go back to the page the user wanted, otherwise to their dashboard.
    navigate(location.state?.from || (user.is_staff ? '/admin' : '/my-bookings'), { replace: true })
  }

  // ---- step 1: email/username + password ----
  const handlePassword = async (e) => {
    e.preventDefault()
    const found = {}
    if (!form.login.trim()) found.login = 'Enter your email or username.'
    if (!form.password) found.password = 'Enter your password.'
    setErrors(found)
    if (Object.keys(found).length) return

    setLoading(true)
    try {
      const result = await login(form.login.trim(), form.password, form.channel)
      if (result.otp_required) {
        setOtp(result)
        setCooldown(result.resend_in || 30)
        if (!result.demo_mode) toast.success(`We sent a 6-digit code to ${result.destination}.`)
      } else {
        finish(result.user)
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Login failed. Check your details and try again.'))
    } finally {
      setLoading(false)
    }
  }

  // ---- step 2: the 6-digit code ----
  const handleCode = async (e) => {
    e.preventDefault()
    if (!/^[0-9]{6}$/.test(code)) { setErrors({ code: 'Enter the 6-digit code.' }); return }
    setErrors({})
    setLoading(true)
    try {
      finish(await verifyOtp(otp.challenge, code))
    } catch (error) {
      setErrors({ code: getErrorMessage(error, 'That code did not work.') })
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    try {
      const result = await resendOtp(otp.challenge)
      setOtp(result)
      setCode('')
      setCooldown(result.resend_in || 30)
      toast.success(`A new code was sent to ${result.destination}.`)
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not resend the code.'))
    }
  }

  const backToPassword = () => { setOtp(null); setCode(''); setErrors({}) }

  return (
    <section className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-10">
      <GlassCard shine className="w-full p-7 sm:p-9">
        {!otp ? (
          <>
            <h1 className="text-4xl font-extrabold tracking-tight text-white">Welcome back</h1>
            <p className="mt-2 text-muted">Log in to book tickets and manage your bookings.</p>

            <form onSubmit={handlePassword} noValidate className="mt-7 space-y-5">
              <Field label="Email or username" name="login" value={form.login} onChange={handleChange} error={errors.login} autoComplete="username" placeholder="you@example.com" />
              <Field label="Password" name="password" type="password" value={form.password} onChange={handleChange} error={errors.password} autoComplete="current-password" placeholder="Your password" />

              <fieldset>
                <legend className="mb-2 text-sm font-medium text-snow/90">Send my login code by</legend>
                <div className="grid grid-cols-2 gap-3">
                  {CHANNELS.map(({ value, label, icon: Icon }) => (
                    <label key={value} className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm transition ${form.channel === value ? 'border-azure bg-cobalt/40 text-white' : 'border-white/15 bg-white/5 text-snow/80 hover:border-azure/60'}`}>
                      <input type="radio" name="channel" value={value} checked={form.channel === value} onChange={handleChange} className="sr-only" />
                      <Icon size={16} /> {label}
                    </label>
                  ))}
                </div>
              </fieldset>

              <button type="submit" className="btn btn-primary w-full" disabled={loading}>
                <LogIn size={18} /> {loading ? 'Checking...' : 'Continue'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-muted">
              New to Nexora? <Link to="/register" className="font-semibold text-azure hover:underline">Create an account</Link>
            </p>
          </>
        ) : (
          <>
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-cobalt/40 text-azure"><ShieldCheck size={24} /></span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white">Enter your code</h1>
            <p className="mt-2 text-muted">
              {otp.demo_mode ? 'A 6-digit code was created for' : 'We sent a 6-digit code ' + (otp.channel === 'phone' ? 'by SMS' : 'by email') + ' to'} <span className="font-semibold text-white">{otp.destination}</span>. It expires in {Math.round((otp.expires_in || 300) / 60)} minutes.
            </p>

            {otp.demo_mode && (
              <p className="mt-4 rounded-xl border border-vermilion/50 bg-vermilion/10 p-3 text-sm text-[#ffb4a3]" role="note">
                <span className="font-semibold">Demo mode:</span> the code was <span className="font-semibold">not</span> really {otp.channel === 'phone' ? 'texted' : 'emailed'}.
                Find it in the terminal where the backend is running.
                {otp.channel === 'email' && ' To get real emails, add your Gmail details to backend/.env (see README) and restart the backend.'}
              </p>
            )}

            <form onSubmit={handleCode} noValidate className="mt-6 space-y-5">
              <Field label="Verification code" name="code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} error={errors.code}
                inputMode="numeric" autoComplete="one-time-code" placeholder="123456" maxLength={6} autoFocus />
              <button type="submit" className="btn btn-primary w-full" disabled={loading}>{loading ? 'Verifying...' : 'Verify and log in'}</button>
            </form>

            <div className="mt-5 flex items-center justify-between text-sm">
              <button type="button" onClick={backToPassword} className="text-muted hover:text-white">&larr; Back</button>
              <button type="button" onClick={handleResend} disabled={cooldown > 0} className="font-semibold text-azure hover:underline disabled:cursor-not-allowed disabled:text-muted disabled:no-underline">
                {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
              </button>
            </div>
          </>
        )}
      </GlassCard>
    </section>
  )
}
