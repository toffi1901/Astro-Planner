import { createContext, useContext, useEffect, useState } from "react"
import { refresh, login as apiLogin, logout as apiLogout, getProfile, setSessionExpiredHandler } from './api.js'

const AuthContext = createContext(null)

function AuthProvider({ children }) {
  const [isAuth, setIsAuth] = useState(false)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  // сессию закрыли на сервере: после смены пароля или действий администратора
  const [sessionExpired, setSessionExpired] = useState(false)

  const loadUser = async () => {
    try { setUser(await getProfile()) } catch { setUser(null) }
  }

  const expireSession = () => {
    setIsAuth(false)
    setUser(null)
    setSessionExpired(true)
  }

  useEffect(() => {
    setSessionExpiredHandler(expireSession)
    refresh()
      .then(async ok => {
        setIsAuth(ok)
        if (ok) await loadUser()
      })
      // сервер недоступен: считаем пользователя гостем, чтобы страница не ждала вечно
      .catch(() => setIsAuth(false))
      .finally(() => setLoading(false))
  }, [])

  const login = async (email, password) => {
    await apiLogin(email, password)
    await loadUser()
    setIsAuth(true)
    setSessionExpired(false)
  }

  const logout = async () => {
    await apiLogout()
    setIsAuth(false)
    setUser(null)
    setSessionExpired(false)
  }

  return (
    <AuthContext.Provider value={{ isAuth, user, loading, sessionExpired, login, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export default AuthProvider
export const useAuth = () => useContext(AuthContext)