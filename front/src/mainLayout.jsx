import { Outlet, NavLink } from "react-router";

export default function MainLayout() {
  return (
    <>
    <header>
      <nav>
        <NavLink to='/'>главная</NavLink>
        <NavLink to='/profile'>профиль</NavLink>
        <NavLink to='/satellites'>наблюдения</NavLink>
      </nav>
    </header>
    <main>
      <Outlet/> { }
    </main>
    </>
  )
}