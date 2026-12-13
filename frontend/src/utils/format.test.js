import { formatCurrency, formatDate, formatTime, getErrorMessage, getFieldErrors } from './format'

describe('format helpers', () => {
  test('formatCurrency uses rupees', () => {
    expect(formatCurrency('2499.00')).toContain('2,499')
    expect(formatCurrency(0)).toContain('0')
  })
  test('formatDate and formatTime are readable', () => {
    expect(formatDate('2030-01-15')).toContain('2030')
    expect(formatTime('20:00:00')).toBe('8:00 PM')
  })
  test('getErrorMessage reads DRF detail, field errors and network errors', () => {
    expect(getErrorMessage({ response: { data: { detail: 'Nope' } } })).toBe('Nope')
    expect(getErrorMessage({ response: { data: { tickets: ['Only 3 seats are left.'] } } })).toBe('Only 3 seats are left.')
    expect(getErrorMessage({ message: 'Network Error' })).toMatch(/backend is running/)
  })
  test('getFieldErrors maps first message per field', () => {
    expect(getFieldErrors({ response: { data: { email: ['Taken'], username: ['Bad', 'Worse'] } } })).toEqual({ email: 'Taken', username: 'Bad' })
  })
})
