import api from './api'

export const engagementService = {
  stats: () => api.get('/stats/').then((r) => r.data),
  subscribe: (email) => api.post('/newsletter/', { email }).then((r) => r.data),
  contact: (payload) => api.post('/contact/', payload).then((r) => r.data),
}
