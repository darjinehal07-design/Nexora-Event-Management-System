import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'

export const sampleEvent = {
  id: 1, event_code: 'NX-TEST-01', name: 'Cobalt Nights', description: 'Live electronic music.', venue: 'Skyline Arena',
  category: 'music', date: '2030-01-15', time: '20:00:00', ticket_price: '2499.00', total_seats: 100, available_seats: 40,
  poster: null, has_started: false, is_sold_out: false,
}

// Render a component inside a router and a fake logged-in/out user.
export function renderWith(ui, { user = null, route = '/', authOverrides = {} } = {}) {
  const auth = {
    user, loading: false, isAuthenticated: Boolean(user), isAdmin: Boolean(user?.is_staff),
    login: vi.fn(), register: vi.fn(), logout: vi.fn(), ...authOverrides,
  }
  return {
    auth,
    ...render(
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </AuthContext.Provider>,
    ),
  }
}
