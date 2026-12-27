import { Outlet } from 'react-router'
import Header from './Header'

// Cadre commun à toutes les pages : menu en haut, page en dessous
export default function Layout() {
  return (
    <div className="min-h-screen">
      <Header />

      <main>
        <Outlet />
      </main>
    </div>
  )
}