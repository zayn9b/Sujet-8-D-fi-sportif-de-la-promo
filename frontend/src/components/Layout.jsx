import { Outlet } from 'react-router'
import Header from './Header'
import DevSwitcher from './DevSwitcher'

export default function Layout() {
  return (
    <div className="min-h-screen">
      <Header />

      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>

     
      {import.meta.env.DEV && <DevSwitcher />}
    </div>
  )
}