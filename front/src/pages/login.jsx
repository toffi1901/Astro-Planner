import { Link, Navigate } from "react-router";
import { useState } from "react";
import { useAuth } from "../auth.jsx";

function Login() {
  const { login, isAuth, sessionExpired } = useAuth()

  const [email, SetEmail] = useState('')
  const [password, SetPwd] = useState('')
  const [error, setError] = useState('')

  async function HandleSubmit(e) {
    e.preventDefault()
    try {
      await login(email, password)
    } catch (err) {
      setError(err.message)
    }
  }

  if (isAuth) return <Navigate to='/satellites' />

  return (
    <div>
        <h1>Astro Planner авторизация</h1>
        <Link to="/">На главную</Link>
        {sessionExpired && <p>Сессия завершена. Войдите снова.</p>}
        <form onSubmit={HandleSubmit}>
          <div>
            <label htmlFor="email">Эл. почта</label>
            <input type="email"
              value={email}
              required={true}
              onChange={(e)=>SetEmail(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="password">Пароль</label>
            <input type="password"
              value={password}
              required={true}
              onChange={(e)=>SetPwd(e.target.value)}
            />
          </div>
            <button type="submit">Войти</button>
          
        </form>
      {error && <p>{error}</p>}
      <Link to="/registration">Нет аккаунта? Зарегистрируйся!</Link>
    </div>
  )
}

export default Login