import api from './api'
import { tokenStorage } from './tokenStorage'

export const authService = {
  register: (payload) => api.post('/auth/register/', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login/', payload).then((r) => r.data),
  verifyOtp: (payload) => api.post('/auth/verify-otp/', payload).then((r) => r.data),
  resendOtp: (payload) => api.post('/auth/resend-otp/', payload).then((r) => r.data),
  me: () => api.get('/auth/me/').then((r) => r.data),
  logout: () => api.post('/auth/logout/', { refresh: tokenStorage.getRefresh() }),
}
