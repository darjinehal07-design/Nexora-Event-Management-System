import api from './api'

export const bookingService = {
  mine: () => api.get('/bookings/me/').then((r) => r.data),
  cancel: (id) => api.post(`/bookings/${id}/cancel/`).then((r) => r.data),
  all: () => api.get('/bookings/').then((r) => r.data),      // admin
  stats: () => api.get('/bookings/stats/').then((r) => r.data), // admin
}
