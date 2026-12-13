// Renders each page with mocked API data to make sure nothing crashes and the key content appears.
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { renderWith, sampleEvent } from '../test/helpers'

vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() }, Toaster: () => null }))
vi.mock('../services/eventService', () => ({
  eventService: {
    list: vi.fn().mockResolvedValue({ count: 1, results: [{ id: 1, event_code: 'NX-TEST-01', name: 'Cobalt Nights', description: 'Live electronic music.', venue: 'Skyline Arena', category: 'music', date: '2030-01-15', time: '20:00:00', ticket_price: '2499.00', total_seats: 100, available_seats: 40, poster: null, has_started: false, is_sold_out: false }] }),
    get: vi.fn(),
    book: vi.fn(),
  },
}))
vi.mock('../services/engagementService', () => ({
  engagementService: { stats: vi.fn().mockResolvedValue({ upcoming_events: 12, tickets_sold: 340, members: 58, venues: 9 }), subscribe: vi.fn(), contact: vi.fn() },
}))
vi.mock('../services/bookingService', () => ({
  bookingService: {
    mine: vi.fn().mockResolvedValue([
      { id: 7, event_id: 1, event_name: 'Cobalt Nights', event_date: '2030-01-15', event_time: '20:00:00', venue: 'Skyline Arena', tickets: 2, price_per_ticket: '2499.00', total_price: '4998.00', booking_date: '2029-12-01T10:00:00Z', status: 'confirmed', can_cancel: true },
      { id: 8, event_id: 1, event_name: 'Old Show', event_date: '2020-01-15', event_time: '20:00:00', venue: 'Hall', tickets: 1, price_per_ticket: '100.00', total_price: '100.00', booking_date: '2019-12-01T10:00:00Z', status: 'cancelled', can_cancel: false },
    ]),
    cancel: vi.fn(),
    all: vi.fn().mockResolvedValue([
      { id: 1, event_id: 1, event_name: 'Cobalt Nights', event_code: 'NX-TEST-01', event_date: '2030-01-15', customer_name: 'Alice Doe', customer_username: 'alice', customer_email: 'alice@example.com', tickets: 2, price_per_ticket: '2499.00', total_price: '4998.00', booking_date: '2029-12-01T10:00:00Z', status: 'confirmed' },
      { id: 2, event_id: 1, event_name: 'Cobalt Nights', event_code: 'NX-TEST-01', event_date: '2030-01-15', customer_name: 'Alice Doe', customer_username: 'alice', customer_email: 'alice@example.com', tickets: 1, price_per_ticket: '2499.00', total_price: '2499.00', booking_date: '2029-12-02T10:00:00Z', status: 'confirmed' },
      { id: 3, event_id: 1, event_name: 'Cobalt Nights', event_code: 'NX-TEST-01', event_date: '2030-01-15', customer_name: 'Bob Roe', customer_username: 'bob', customer_email: 'bob@example.com', tickets: 4, price_per_ticket: '2499.00', total_price: '9996.00', booking_date: '2029-12-03T10:00:00Z', status: 'cancelled' },
    ]),
    stats: vi.fn().mockResolvedValue({ total_events: 12, total_bookings: 3, tickets_sold: 9, available_seats: 800, revenue: '12000.00' }),
  },
}))

import { eventService } from '../services/eventService'
import Home from './Home'
import Events from './Events'
import EventDetails from './EventDetails'
import MyBookings from './MyBookings'
import AdminDashboard from './AdminDashboard'
import About from './About'
import Contact from './Contact'

const user = { username: 'alice', full_name: 'Alice', email: 'alice@example.com', is_staff: false }

test('Home shows hero, featured events and statistics', async () => {
  renderWith(<Home />)
  expect(screen.getByText('Discover Experiences Beyond Ordinary.')).toBeInTheDocument()
  expect(await screen.findAllByText('Cobalt Nights')).not.toHaveLength(0)
  expect(await screen.findByText('Tickets sold')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /explore events/i })).toBeInTheDocument()
})

test('Home hero shows the "next unforgettable night" card with a seats-left box', async () => {
  renderWith(<Home />)
  expect(screen.getByText('Your next unforgettable night.')).toBeInTheDocument()
  expect(screen.getByText('ADMIT ONE')).toBeInTheDocument()
  await waitFor(() => expect(screen.getByTestId('seats-left')).toHaveTextContent('40'))
  expect(screen.queryByText('Next up')).not.toBeInTheDocument()   // the old upcoming-event ticket is gone
})

test('Events page lists events from the API and sends the upcoming filter', async () => {
  renderWith(<Events />)
  expect(await screen.findByRole('heading', { name: 'Cobalt Nights' })).toBeInTheDocument()
  expect(eventService.list).toHaveBeenCalledWith(expect.objectContaining({ upcoming: true, page: 1 }))
  expect(screen.getByRole('button', { name: 'Tech' })).toBeInTheDocument()
})

test('Events page shows an empty state when nothing matches', async () => {
  eventService.list.mockResolvedValueOnce({ count: 0, results: [] })
  renderWith(<Events />)
  expect(await screen.findByText('No events match')).toBeInTheDocument()
})

describe('EventDetails booking rules', () => {
  const renderDetails = (event, u) => {
    eventService.get.mockResolvedValue(event)
    return renderWith(<Routes><Route path="/events/:id" element={<EventDetails />} /></Routes>, { route: '/events/1', user: u })
  }
  test('logged-in user can change tickets and sees the total', async () => {
    renderDetails(sampleEvent, user)
    expect(await screen.findByText('About this event')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'More tickets' }))
    expect(screen.getByTestId('total-price').textContent).toContain('4,998')
    expect(screen.getByRole('button', { name: 'Book Now' })).toBeEnabled()
  })
  test('booking shows the "Your booking is confirmed" pop-up, and it stays until closed', async () => {
    eventService.book.mockResolvedValue({ id: 99, event_name: 'Cobalt Nights', event_date: '2030-01-15', event_time: '20:00:00', venue: 'Skyline Arena', tickets: 1, price_per_ticket: '2499.00', total_price: '2499.00', email_status: 'sent' })
    renderDetails(sampleEvent, user)
    await userEvent.click(await screen.findByRole('button', { name: 'Book Now' }))
    const dialog = await screen.findByRole('dialog', { name: 'Your booking is confirmed' })
    expect(dialog).toHaveTextContent('#99')
    expect(dialog).toHaveTextContent('alice@example.com')
    await new Promise((r) => setTimeout(r, 6000))     // still there after 6 seconds
    expect(screen.getByRole('dialog', { name: 'Your booking is confirmed' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Done' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  }, 15000)
  test('booking is disabled when logged out', async () => {
    renderDetails(sampleEvent, null)
    expect(await screen.findByRole('button', { name: 'Book Now' })).toBeDisabled()
    expect(screen.getByText(/Log in to book tickets/)).toBeInTheDocument()
  })
  test('booking is disabled when sold out or started', async () => {
    renderDetails({ ...sampleEvent, is_sold_out: true, available_seats: 0 }, user)
    expect(await screen.findByRole('button', { name: 'Book Now' })).toBeDisabled()
  })
  test('booking is disabled once the event has started', async () => {
    renderDetails({ ...sampleEvent, has_started: true }, user)
    expect(await screen.findByRole('button', { name: 'Book Now' })).toBeDisabled()
    expect(screen.getByText(/already started/)).toBeInTheDocument()
  })
})

test('MyBookings shows bookings, status and a cancel button only when allowed', async () => {
  renderWith(<MyBookings />, { user })
  expect(await screen.findByText('Booking #7')).toBeInTheDocument()
  expect(screen.getAllByRole('button', { name: 'Cancel booking' })).toHaveLength(1)
  await userEvent.click(screen.getByRole('button', { name: 'Cancel booking' }))
  expect(await screen.findByText('Cancel this booking?')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('tab', { name: 'Cancelled' }))
  await waitFor(() => expect(screen.queryByText('Booking #7')).not.toBeInTheDocument())
})

test('AdminDashboard shows statistics and the event table', async () => {
  renderWith(<AdminDashboard />, { user: { ...user, is_staff: true } })
  expect(await screen.findByText('Total events')).toBeInTheDocument()
  expect((await screen.findAllByText('NX-TEST-01')).length).toBeGreaterThan(0)
  await userEvent.click(screen.getByRole('button', { name: /create event/i }))
  expect(await screen.findByRole('dialog', { name: 'Create event' })).toBeInTheDocument()
})

test('About and Contact pages render', () => {
  renderWith(<About />)
  expect(screen.getByText('About Nexora Events')).toBeInTheDocument()
  renderWith(<Contact />)
  expect(screen.getByRole('button', { name: /send message/i })).toBeInTheDocument()
})

test('Admin bookings show who paid what, with totals that ignore cancelled bookings', async () => {
  renderWith(<AdminDashboard />, { user: { ...user, is_staff: true } })
  expect(await screen.findByText('Bookings and payments')).toBeInTheDocument()
  // Alice paid 4,998 + 2,499 = 7,497 for 3 tickets; Bob's cancelled 9,996 is not counted.
  expect((await screen.findByTestId('paid-total')).textContent).toContain('7,497')
  expect(screen.getByText('Payments by customer')).toBeInTheDocument()
  expect(screen.getAllByText('bob@example.com').length).toBeGreaterThan(0)
  expect(screen.getAllByText('@alice').length).toBeGreaterThan(1)
})
