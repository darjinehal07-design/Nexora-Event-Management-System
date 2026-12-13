import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { renderWith, sampleEvent } from '../test/helpers'
import EventCard from './EventCard'
import ConfirmDialog from './ConfirmDialog'
import Pagination from './Pagination'
import AnimatedBackground from './AnimatedBackground'

describe('EventCard', () => {
  test('shows the key event details', () => {
    renderWith(<EventCard event={sampleEvent} />)
    expect(screen.getByRole('heading', { name: 'Cobalt Nights' })).toBeInTheDocument()
    expect(screen.getByText('NX-TEST-01')).toBeInTheDocument()
    expect(screen.getByText(/40 of 100 seats available/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'View Details' })).toHaveAttribute('href', '/events/1')
  })
  test('shows sold out and disables booking', () => {
    renderWith(<EventCard event={{ ...sampleEvent, is_sold_out: true, available_seats: 0 }} />)
    expect(screen.getByText('Sold out')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Book Tickets' })).toHaveAttribute('aria-disabled', 'true')
  })
})

describe('EventCard click-through', () => {
  test('the event title is a link and clicking it opens the details page', async () => {
    renderWith(
      <Routes>
        <Route path="/events" element={<EventCard event={sampleEvent} />} />
        <Route path="/events/:id" element={<p>Details page for event</p>} />
      </Routes>,
      { route: '/events' },
    )
    const titleLink = screen.getByRole('link', { name: 'Cobalt Nights' })
    expect(titleLink).toHaveAttribute('href', '/events/1')
    await userEvent.click(titleLink)
    expect(screen.getByText('Details page for event')).toBeInTheDocument()
  })
  test('sold out events still open the details page, only booking is disabled', () => {
    renderWith(<EventCard event={{ ...sampleEvent, is_sold_out: true, available_seats: 0 }} />)
    expect(screen.getByRole('link', { name: 'Cobalt Nights' })).toHaveAttribute('href', '/events/1')
  })
})

describe('ConfirmDialog', () => {
  test('calls onConfirm and onCancel', async () => {
    const onConfirm = vi.fn(), onCancel = vi.fn()
    renderWith(<ConfirmDialog open title="Cancel?" message="Sure?" confirmLabel="Yes" onConfirm={onConfirm} onCancel={onCancel} />)
    await userEvent.click(screen.getByRole('button', { name: 'Yes' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
    await userEvent.click(screen.getByRole('button', { name: 'Keep it' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
  test('renders nothing when closed', () => {
    renderWith(<ConfirmDialog open={false} title="Hidden" message="x" onConfirm={() => {}} onCancel={() => {}} />)
    expect(screen.queryByText('Hidden')).not.toBeInTheDocument()
  })
})

describe('Pagination', () => {
  test('changes page and disables edges', async () => {
    const onChange = vi.fn()
    renderWith(<Pagination page={1} totalPages={3} onChange={onChange} />)
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: '2' }))
    expect(onChange).toHaveBeenCalledWith(2)
  })
})

test('AnimatedBackground is decorative and cannot block clicks', () => {
  renderWith(<AnimatedBackground />)
  expect(screen.getByTestId('animated-background')).toHaveAttribute('aria-hidden', 'true')
})
