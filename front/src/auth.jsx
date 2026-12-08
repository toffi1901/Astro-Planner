import { createContext, useContext, useEffect, useState } from "react"
import { refresh, login as apiLogin, logout as apiLogout, getProfile } from './api.js'

const AuthContext = createContext(null)

function AuthProvider({ children }) {
  const [isAuth, setIsAuth] = useState(false)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadUser = async () => {
    try { setUser(await getProfile()) } catch { setUser(null) }
  }

  useEffect(() => {
    refresh().then(async ok => {
      setIsAuth(ok)
      if (ok) await loadUser()
      setLoading(false)
    })
  }, [])

  const login = async (email, password) => {
    await apiLogin(email, password)
    await loadUser()
    setIsAuth(true)
  }

  const logout = async () => {
    await apiLogout()
    setIsAuth(false)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ isAuth, user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export default AuthProvider
export const useAuth = () => useContext(AuthContext)