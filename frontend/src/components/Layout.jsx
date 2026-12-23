import { Outlet } from 'react-router'
import Header from './Header'
import DevSwitcher from './DevSwitcher'

export default function Layout() {
  return (
    <div className="min-h-screen">
      <Header />

      <main>
        <Outlet />
      </main>

      {/* Outil de démo : à SUPPRIMER quand la connexion Discord fonctionnera */}
     
      {import.meta.env.DEV && <DevSwitcher />}
    </div>
  )
}