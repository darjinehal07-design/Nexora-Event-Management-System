// Small formatting helpers used all over the UI.

export const formatCurrency = (value) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(value) || 0)

// "2026-12-21" -> "Mon, 21 Dec 2026" (parsed as a local date, no timezone shift)
export const formatDate = (isoDate) => {
  const [y, m, d] = isoDate.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

// "20:00:00" -> "8:00 PM"
export const formatTime = (isoTime) => {
  const [h, min] = isoTime.split(':').map(Number)
  return new Date(2000, 0, 1, h, min).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase()
}

export const formatDateTime = (isoDateTime) =>
  new Date(isoDateTime).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })

// Event start as a local Date object
export const eventStart = (event) => new Date(`${event.date}T${event.time}`)

/** Turn any API/axios error into one readable sentence. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error?.response) {
    return error?.code === 'ERR_NETWORK' || error?.message === 'Network Error'
      ? 'Cannot reach the server. Make sure the backend is running.'
      : fallback
  }
  const data = error.response.data
  if (!data || typeof data !== 'object') return fallback
  if (data.detail) return Array.isArray(data.detail) ? data.detail[0] : String(data.detail)
  const first = Object.values(data)[0]
  return Array.isArray(first) ? String(first[0]) : first ? String(first) : fallback
}

/** DRF field errors -> { fieldName: "first message" } for showing under inputs. */
export function getFieldErrors(error) {
  const data = error?.response?.data
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {}
  return Object.fromEntries(
    Object.entries(data).map(([field, msg]) => [field, Array.isArray(msg) ? String(msg[0]) : String(msg)]),
  )
}
