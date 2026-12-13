import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { LogOut, Menu, ShieldCheck, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import Logo from './Logo'

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/events', label: 'Explore Events' },
  { to: '/my-bookings', label: 'My Bookings' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
]

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  const linkClass = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${isActive ? 'bg-white/10 text-white' : 'text-snow/75 hover:text-white'}`

  const handleLogout = async () => {
    await logout()
    setOpen(false)
    toast.success('You have been logged out.')
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
      <nav className="glass mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3" aria-label="Main">
        <Logo />

        <div className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
          {isAdmin && (
            <NavLink to="/admin" className={linkClass}>
              <span className="inline-flex items-center gap-1"><ShieldCheck size={15} /> Admin</span>
            </NavLink>
          )}
        </div>

        <div className="hidden items-center gap-2 lg:flex">
          {isAuthenticated ? (
            <>
              <span className="mr-1 text-sm text-muted">Hi, <span className="text-white">{user.full_name || user.username}</span></span>
              <button className="btn btn-ghost btn-sm" onClick={handleLogout}><LogOut size={15} /> Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">Login</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Register</Link>
            </>
          )}
        </div>

        <button className="btn btn-ghost btn-sm lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-expanded={open}>
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </nav>

      {open && (
        <div className="glass mx-auto mt-2 flex max-w-7xl flex-col gap-1 p-3 lg:hidden">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={linkClass} onClick={() => setOpen(false)}>{l.label}</NavLink>
          ))}
          {isAdmin && <NavLink to="/admin" className={linkClass} onClick={() => setOpen(false)}>Admin Dashboard</NavLink>}
          <div className="mt-2 flex gap-2 border-t border-white/10 pt-3">
            {isAuthenticated ? (
              <button className="btn btn-ghost btn-sm flex-1" onClick={handleLogout}><LogOut size={15} /> Logout</button>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm flex-1" onClick={() => setOpen(false)}>Login</Link>
                <Link to="/register" className="btn btn-primary btn-sm flex-1" onClick={() => setOpen(false)}>Register</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
