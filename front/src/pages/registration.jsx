import { Link, useNavigate } from "react-router";
import { useState } from "react";
import { reg } from "../api";

function Registration() {
  let navigate = useNavigate()
  
  const [email, SetEmail] = useState('')
  const [password, SetPwd] = useState('')
  const [password2, SetPwd2] = useState('')
  const [error, setError] = useState('')
  const mismatch = (password2 !== '') && (password !== password2)

  async function HandleSubmit(e) {
    e.preventDefault()
    try {
      await reg(email, password)
      navigate("/login")
    } catch (err) {
      setError(err.message)
    }
  }
  return (
    <div>
        <h1>Astro Planner регистрация</h1>
        <Link to="/">На главную</Link>
        <form onSubmit={HandleSubmit}>
          <div>
            <label htmlFor="email">Эл. почта</label>
            <input type="email"
              value={email}
              placeholder="Ваша почта"
              required={true}
              onChange={(e)=>SetEmail(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="password">Пароль</label>
            <input type="password"
              value={password}
              required={true}
              placeholder="Ваш пароль [a-zA-Z0-9]"
              onChange={(e)=>SetPwd(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="password2">Подтвердите пароль</label>
            {mismatch && <span className="error-lite">Пароли не совпадают</span>}
            <input
              type="password"
              value={password2}
              required={true}
              placeholder="Ваш пароль [a-zA-Z0-9]"
              onChange={(e)=> SetPwd2(e.target.value)}
            />
          </div>
          <button type="submit" disabled={mismatch}>Зарегистрироваться</button>
          
        </form>
      {error && <p>{error}</p>}
    </div>
  )
}

export default Registration