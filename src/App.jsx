import { useEffect, useState } from 'react'
import './App.css'
import ShipmentsPage from './pages/Shipments.jsx'
import VehiclesPage from './pages/Vehicles.jsx'

function currentRoute() {
  const route = window.location.hash.replace(/^#\/?/, '')
  return route === 'vehicles' ? 'vehicles' : 'shipments'
}

function initialTheme() {
  const saved = window.localStorage.getItem('yuknazorat-theme')
  if (saved === 'dark' || saved === 'light') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export default function App() {
  const [route, setRoute] = useState(currentRoute)
  const [theme, setTheme] = useState(initialTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem('yuknazorat-theme', theme)
  }, [theme])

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
          <button
            type="button"
            className="theme-toggle"
            onClick={() => setTheme((value) => (value === 'dark' ? 'light' : 'dark'))}
            aria-label={theme === 'dark' ? 'Kunduzgi rejimga o\'tish' : 'Tun rejimga o\'tish'}
            title={theme === 'dark' ? 'Kunduzgi rejim' : 'Tun rejimi'}
          >
            {theme === 'dark' ? 'Kun' : 'Tun'}
          </button>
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
