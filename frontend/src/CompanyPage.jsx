import { useState, useEffect } from 'react'
import CreateTrip from './CreateTrip'
import TripList from './TripList'
import DriversPanel from './DriversPanel'
import Login from './Login'
import { API_URL, authFetch } from './api'
import TopLeft from './TopLeft'
import CompanyInbox from './CompanyInbox'
import VehiclesPanel from './VehiclesPanel'
import TodayBoard from './TodayBoard'
import FuelPanel from './FuelPanel'
import DepotPanel from './DepotPanel'

function CompanyPage({ t }) {
  const [trips, setTrips] = useState([])
  const [drivers, setDrivers] = useState([])
  const [token, setToken] = useState(localStorage.getItem('access') || '')
  const [companyName, setCompanyName] = useState('')
  const [logoText, setLogoText] = useState('')
  const [depot, setDepot] = useState({ name: '', address: '', phone: '' })

  function handleLogin(access, refresh) {
    localStorage.setItem('access', access)
    localStorage.setItem('refresh', refresh)
    setToken(access)
  }

  function clearSession() {
    localStorage.removeItem('access')
    localStorage.removeItem('refresh')
    setToken('')
    setTrips([])
    setCompanyName('')
    setLogoText('')
    setDepot({ name: '', address: '', phone: '' })
  }

  async function loadTrips() {
    const response = await authFetch(API_URL + '/api/trips/')
    if (response.ok) {
      setTrips(await response.json())
    } else {
      clearSession()
    }
  }

  async function loadMe() {
    const response = await authFetch(API_URL + '/api/me/')
    if (response.ok) {
      const data = await response.json()
      setCompanyName(data.company_name)
      setLogoText(data.logo_text)
      setDepot({
        name: data.depot_name,
        address: data.depot_address,
        phone: data.depot_phone,
      })
    }
  }

  async function loadDrivers() {
    const response = await authFetch(API_URL + '/api/drivers/')
    if (response.ok) {
      setDrivers(await response.json())
    }
  }

  async function logout() {
    try {
      await fetch(API_URL + '/api/logout/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh: localStorage.getItem('refresh') }),
      })
    } finally {
      clearSession()
    }
  }

  useEffect(() => {
    if (token) {
      loadTrips()
      loadMe()
      loadDrivers()
      const timer = setInterval(() => {
        loadTrips()
        loadDrivers()
      }, 30000)
      return () => clearInterval(timer)
    }
  }, [token])

  return (
    <div>
      <header className="page-header">
        <TopLeft t={t} />
        {token && (
          <CompanyInbox drivers={drivers} onChanged={loadDrivers} t={t} />
        )}
        <div className="company-brand">
          {logoText && <span className="company-logo">{logoText}</span>}
          <span className="company-name">{companyName}</span>
        </div>
        {token && <button onClick={logout}>{t.logout}</button>}
      </header>

      {token ? (
        <>
          <TodayBoard trips={trips} t={t} onDeleted={loadTrips} />
          <CreateTrip
            drivers={drivers}
            onCreated={loadTrips}
            t={t}
            depot={depot}
          />
          <DriversPanel
            drivers={drivers}
            trips={trips}
            onCreated={loadDrivers}
            t={t}
          />
          <TripList trips={trips} t={t} onDeleted={loadTrips} />
          <VehiclesPanel t={t} />
          <FuelPanel t={t} />
          <DepotPanel depot={depot} onSaved={loadMe} t={t} />
        </>
      ) : (
        <Login onLogin={handleLogin} t={t} />
      )}
    </div>
  )
}

export default CompanyPage
