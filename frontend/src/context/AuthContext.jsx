import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authService } from '../services/authService'
import { tokenStorage } from '../services/tokenStorage'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => tokenStorage.getUser())
  const [loading, setLoading] = useState(() => Boolean(tokenStorage.getAccess()))

  // On first load, check the saved token is still valid.
  useEffect(() => {
    if (!tokenStorage.getAccess()) return
    authService
      .me()
      .then((freshUser) => {
        setUser(freshUser)
        tokenStorage.setUser(freshUser)
      })
      .catch(() => {})   // the API interceptor already signs us out if the token is dead
      .finally(() => setLoading(false))
  }, [])

  // The API layer fires this event when the refresh token fails.
  useEffect(() => {
    const onLogout = () => setUser(null)
    window.addEventListener('auth:logout', onLogout)
    return () => window.removeEventListener('auth:logout', onLogout)
  }, [])

  // Step 1 of login. Returns { otp_required: true, challenge, ... } when a code was sent,
  // or { user } when OTP is switched off on the server.
  const login = useCallback(async (loginValue, password, channel = 'email') => {
    const data = await authService.login({ login: loginValue, password, channel })
    if (data.otp_required) return data
    tokenStorage.save(data)
    setUser(data.user)
    return data
  }, [])

  // Step 2 of login: the 6-digit code. Success signs the user in.
  const verifyOtp = useCallback(async (challenge, code) => {
    const data = await authService.verifyOtp({ challenge, code })
    tokenStorage.save(data)
    setUser(data.user)
    return data.user
  }, [])

  const resendOtp = useCallback((challenge) => authService.resendOtp({ challenge }), [])

  const register = useCallback(async (payload) => {
    const data = await authService.register(payload)
    tokenStorage.save(data)
    setUser(data.user)
    return data.user
  }, [])

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } catch {
      // even if the server call fails we still sign out locally
    }
    tokenStorage.clear()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, loading, isAuthenticated: Boolean(user), isAdmin: Boolean(user?.is_staff), login, verifyOtp, resendOtp, register, logout }),
    [user, loading, login, verifyOtp, resendOtp, register, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
