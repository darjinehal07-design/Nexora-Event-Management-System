// Whole-app test: clicking an event card on /events must open that event's detail page.
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { sampleEvent } from '../test/helpers'

vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() }, Toaster: () => null }))
vi.mock('../services/eventService', () => {
  const event = { id: 1, event_code: 'NX-TEST-01', name: 'Cobalt Nights', description: 'Live electronic music.', venue: 'Skyline Arena', category: 'music', date: '2030-01-15', time: '20:00:00', ticket_price: '2499.00', total_seats: 100, available_seats: 40, poster: null, has_started: false, is_sold_out: false }
  return { eventService: { list: vi.fn().mockResolvedValue({ count: 1, results: [event] }), get: vi.fn().mockResolvedValue(event), book: vi.fn() } }
})
vi.mock('../services/engagementService', () => ({ engagementService: { stats: vi.fn().mockResolvedValue({}), subscribe: vi.fn(), contact: vi.fn() } }))

import App from '../App'

const openEvents = async () => {
  render(<MemoryRouter initialEntries={['/events']}><App /></MemoryRouter>)
  return screen.findByRole('heading', { name: sampleEvent.name })
}

test('clicking the event title opens the event details page', async () => {
  const heading = await openEvents()
  await userEvent.click(heading)
  expect(await screen.findByText('About this event')).toBeInTheDocument()
  expect(screen.getByText('Live electronic music.')).toBeInTheDocument()
})

test('clicking anywhere on the card (the poster area) opens the event details page', async () => {
  const heading = await openEvents()
  await userEvent.click(heading.closest('article').querySelector('img, [aria-hidden="true"]'))
  expect(await screen.findByText('About this event')).toBeInTheDocument()
})

test('the View Details button still opens the details page (only once)', async () => {
  await openEvents()
  await userEvent.click(screen.getByRole('link', { name: 'View Details' }))
  expect(await screen.findByText('About this event')).toBeInTheDocument()
})
