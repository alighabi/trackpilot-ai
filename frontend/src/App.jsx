import { useState, useEffect } from 'react'
import CreateTrip from './CreateTrip'
import TripList from './TripList'
import StatusBadge from './StatusBadge'
import Login from './Login'
import { API_URL } from './api'
import Background from './Background'
import Footer from './Footer'
import { translations } from './translations'

function App() {
  const [code, setCode] = useState('')
  const [trip, setTrip] = useState(null)
  const [error, setError] = useState('')
  const [trips, setTrips] = useState([])
  const [token, setToken] = useState(localStorage.getItem('token') || '')
  const [lang, setLang] = useState('en')
  const t = translations[lang]

  function handleLogin(newToken) {
    localStorage.setItem('token', newToken)
    setToken(newToken)
  }

  function clearSession() {
    localStorage.removeItem('token')
    setToken('')
    setTrips([])
  }

  async function loadTrips() {
    const response = await fetch(API_URL + '/api/trips/', {
      headers: { Authorization: 'Token ' + token },
    })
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
        headers: { Authorization: 'Token ' + token },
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

  async function findTrip() {
    const response = await fetch(API_URL + '/api/driver/' + code + '/')
    if (response.ok) {
      setTrip(await response.json())
      setError('')
    } else {
      setTrip(null)
      setError('Trip not found')
    }
  }

  async function sendAction(action) {
    const response = await fetch(
      API_URL + '/api/driver/' + code + '/' + action + '/',
      { method: 'POST' },
    )

    const data = await response.json()
    if (response.ok) {
      setTrip(data)
      setError('')
      loadTrips()
    } else {
      setError(data.error || 'Too many requests. Please wait a minute.')
    }
  }

  return (
    <div>
      <Background />
      <h1>Track Pilot AI</h1>
      <select
        className="language-select"
        value={lang}
        onChange={(e) => setLang(e.target.value)}
      >
        <option value="it">Italiano</option>
        <option value="en">English</option>
      </select>
      {token ? (
        <>
          <button onClick={logout}>Log out</button>
          <CreateTrip onCreated={loadTrips} token={token} />
          <TripList trips={trips} />
        </>
      ) : (
        <Login onLogin={handleLogin} />
      )}
      <div className="card">
        <h2>{t.Driver}</h2>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder={t.placeholder}
        />
        <button onClick={findTrip}>{t.find}</button>
        {trip && (
          <div>
            <h2>
              {trip.origin}  {trip.destination}
            </h2>
            <p>
              Status: <StatusBadge status={trip.status} />
            </p>
            {trip.status === 'assigned' && (
              <button onClick={() => sendAction('start')}>Start</button>
            )}
            {trip.status === 'started' && (
              <button onClick={() => sendAction('arrive')}>Arrive</button>
            )}
            {trip.status === 'arrived' && (
              <button onClick={() => sendAction('finish')}>Finish</button>
            )}
            {trip.started_at && (
              <p>
                Started: {new Date(trip.started_at).toLocaleString('it-IT')}
              </p>
            )}
            {trip.arrived_at && (
              <p>
                Arrived: {new Date(trip.arrived_at).toLocaleString('it-IT')}
              </p>
            )}
            {trip.finished_at && (
              <p>
                Finished: {new Date(trip.finished_at).toLocaleString('it-IT')}
              </p>
            )}
            {trip.duration && <p>Duration: {trip.duration.split('.')[0]}</p>}
          </div>
        )}
        {error && <p className="error">{error}</p>}
      </div>
      <Footer />
    </div>
  )
}

export default App
