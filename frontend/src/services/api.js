import axios from 'axios'
import { tokenStorage } from './tokenStorage'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

const api = axios.create({ baseURL: API_URL })

// 1) Attach the access token to every request.
api.interceptors.request.use((config) => {
  const token = tokenStorage.getAccess()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// 2) If the access token has expired (401), get a new one with the refresh token and retry once.
let refreshing = null

async function refreshAccessToken() {
  const refresh = tokenStorage.getRefresh()
  if (!refresh) throw new Error('No refresh token')
  const { data } = await axios.post(`${API_URL}/auth/refresh/`, { refresh })
  tokenStorage.setAccess(data.access)
  if (data.refresh) tokenStorage.save({ access: data.access, refresh: data.refresh })
  return data.access
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    const isAuthCall = original?.url?.includes('/auth/login') || original?.url?.includes('/auth/register') || original?.url?.includes('/auth/refresh')
    if (error.response?.status === 401 && !original._retry && !isAuthCall && tokenStorage.getRefresh()) {
      original._retry = true
      try {
        refreshing = refreshing || refreshAccessToken().finally(() => (refreshing = null))
        const newToken = await refreshing
        original.headers.Authorization = `Bearer ${newToken}`
        return api(original)
      } catch {
        tokenStorage.clear()
        window.dispatchEvent(new Event('auth:logout'))   // AuthContext listens and signs the user out
      }
    }
    return Promise.reject(error)
  },
)

export default api
