// Keeps the JWT tokens and the signed-in user in localStorage so a page refresh keeps you logged in.
const ACCESS = 'nexora_access'
const REFRESH = 'nexora_refresh'
const USER = 'nexora_user'

export const tokenStorage = {
  getAccess: () => localStorage.getItem(ACCESS),
  getRefresh: () => localStorage.getItem(REFRESH),
  getUser() {
    try {
      return JSON.parse(localStorage.getItem(USER))
    } catch {
      return null
    }
  },
  setUser: (user) => localStorage.setItem(USER, JSON.stringify(user)),
  setAccess: (access) => localStorage.setItem(ACCESS, access),
  save({ access, refresh, user }) {
    localStorage.setItem(ACCESS, access)
    if (refresh) localStorage.setItem(REFRESH, refresh)
    if (user) localStorage.setItem(USER, JSON.stringify(user))
  },
  clear() {
    ;[ACCESS, REFRESH, USER].forEach((key) => localStorage.removeItem(key))
  },
}
