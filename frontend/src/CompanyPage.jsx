import { useState, useEffect } from 'react'
import CreateTrip from './CreateTrip'
import TripList from './TripList'
import Login from './Login'
import { API_URL, authFetch } from './api'

function CompanyPage({ t }) {
  const [trips, setTrips] = useState([])
  const [token, setToken] = useState(localStorage.getItem('access') || '')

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
  }

  async function loadTrips() {
    const response = await authFetch(API_URL + '/api/trips/')
    if (response.ok) {
      setTrips(await response.json())
    } else {
      clearSession()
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
    }
  }, [token])

  return (
    <div>
      <header className="company-header">
        <span className="logo-box">Track Pilot AI</span>
        <span className="company-name"></span>
        {token && <button onClick={logout}>{t.logout}</button>}
      </header>

      {token ? (
        <>
          <CreateTrip onCreated={loadTrips} t={t} />
          <TripList trips={trips} t={t} />
        </>
      ) : (
        <Login onLogin={handleLogin} t={t} />
      )}
    </div>
  )
}

export default CompanyPage
