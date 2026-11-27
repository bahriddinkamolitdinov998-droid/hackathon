import { useEffect, useState } from 'react'
import './App.css'
import ShipmentsPage from './pages/Shipments.jsx'
import VehiclesPage from './pages/Vehicles.jsx'

function currentRoute() {
  const route = window.location.hash.replace(/^#\/?/, '')
  return route === 'vehicles' ? 'vehicles' : 'shipments'
}

export default function App() {
  const [route, setRoute] = useState(currentRoute)

  useEffect(() => {
    const onHashChange = () => setRoute(currentRoute())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return (
    <div className="app">
      <header className="header">
        <a className="brand" href="#/shipments">
          <span className="brand__mark">Y</span>
          <span>YukNazorat<small>logistika platformasi</small></span>
        </a>
        <nav className="nav" aria-label="Asosiy menyu">
          <a className={route === 'shipments' ? 'active' : ''} href="#/shipments">Yuklar</a>
          <a className={route === 'vehicles' ? 'active' : ''} href="#/vehicles">Mashinalar</a>
        </nav>
      </header>

      <main className="main">
        {route === 'vehicles' ? <VehiclesPage /> : <ShipmentsPage />}
      </main>

      <footer className="footer">
        YukNazorat · Mashina sig'imi nazorat qilinadi · 2026
      </footer>
    </div>
  )
}
