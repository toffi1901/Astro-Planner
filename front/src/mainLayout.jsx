import { NavLink, Outlet } from 'react-router'
import { useAuth } from './auth.jsx'

export default function MainLayout() {
  const { user, isAuth, logout } = useAuth()

  return (
    <>
      <header>
        <nav>
          <NavLink to='/'>главная</NavLink>
          {!isAuth && <NavLink to='/login'>войти</NavLink>}
          {!isAuth && <NavLink to='/registration'>регистрация</NavLink>}
          <NavLink to='/bible'>библиотека</NavLink>
          <NavLink to='/profile'>профиль</NavLink>
          <NavLink to='/satellites'>наблюдения</NavLink>
          {user?.role === 'admin' && <NavLink to='/admin'>админка</NavLink>}
          {isAuth && <button onClick={logout}>выйти</button>}
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  )
}