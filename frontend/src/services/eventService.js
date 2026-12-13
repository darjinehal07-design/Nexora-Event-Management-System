import api from './api'

// Remove empty filter values so the URL stays clean.
const clean = (params) => Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined))

export const eventService = {
  list: (params = {}) => api.get('/events/', { params: clean(params) }).then((r) => r.data),
  get: (id) => api.get(`/events/${id}/`).then((r) => r.data),
  create: (formData) => api.post('/events/', formData).then((r) => r.data),
  update: (id, formData) => api.put(`/events/${id}/`, formData).then((r) => r.data),
  remove: (id) => api.delete(`/events/${id}/`),
  addSeats: (id, seats) => api.post(`/events/${id}/add-seats/`, { seats }).then((r) => r.data),
  book: (id, tickets) => api.post(`/events/${id}/book/`, { tickets }).then((r) => r.data),
}
