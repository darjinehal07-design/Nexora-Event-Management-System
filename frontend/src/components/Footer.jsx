import { Link } from 'react-router-dom'
import Logo from './Logo'

const YEAR = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className="mt-24 px-3 pb-6 sm:px-6">
      <div className="glass mx-auto max-w-7xl p-8 sm:p-10">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo />
            <p className="mt-4 max-w-sm text-sm text-muted">Where Every Moment Becomes an Experience. Book concerts, summits, matches and more in a few taps.</p>
          </div>
          <div>
            <h3 className="mb-3 text-lg font-bold text-white">Explore</h3>
            <ul className="space-y-2 text-sm text-muted">
              <li><Link className="hover:text-azure" to="/events">All events</Link></li>
              <li><Link className="hover:text-azure" to="/my-bookings">My bookings</Link></li>
              <li><Link className="hover:text-azure" to="/about">About us</Link></li>
              <li><Link className="hover:text-azure" to="/contact">Contact</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="mb-3 text-lg font-bold text-white">Account</h3>
            <ul className="space-y-2 text-sm text-muted">
              <li><Link className="hover:text-azure" to="/login">Login</Link></li>
              <li><Link className="hover:text-azure" to="/register">Create account</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-8 border-t border-white/10 pt-5 text-xs text-muted">
          &copy; {YEAR} Nexora Events. All rights reserved.
        </div>
      </div>
    </footer>
  )
}
