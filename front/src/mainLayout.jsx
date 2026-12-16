import { NavLink, Outlet } from 'react-router'
import { useAuth } from './auth.jsx'

export default function MainLayout() {
  const { user, isAuth, loading, logout } = useAuth()

  return (
    <>
      <header>
        <nav>
          <NavLink to='/'>главная</NavLink>
          {/* пока сайт проверяет, выполнен ли вход, эти ссылки не показываем, чтобы не мигали */}
          {!loading && !isAuth && <NavLink to='/login'>войти</NavLink>}
          {!loading && !isAuth && <NavLink to='/registration'>регистрация</NavLink>}
          {isAuth && <NavLink to='/bible'>библиотека</NavLink>}
          {isAuth && <NavLink to='/profile'>профиль</NavLink>}
          {isAuth && <NavLink to='/satellites'>наблюдения</NavLink>}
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