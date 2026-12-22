import { useState, useEffect } from 'react'
import CreateTrip from './CreateTrip'
import TripList from './TripList'
import StatusBadge from './StatusBadge'
import Login from './Login'
import { API_URL, authFetch } from './api'
import Background from './Background'
import Footer from './Footer'
import { translations } from './translations'

function App() {
  const [code, setCode] = useState('')
  const [trip, setTrip] = useState(null)
  const [error, setError] = useState('')
  const [trips, setTrips] = useState([])
  const [token, setToken] = useState(localStorage.getItem('access') || '')
  const [lang, setLang] = useState(localStorage.getItem('lang') || 'en')
  const t = translations[lang]

  function changeLang(newLang) {
    setLang(newLang)
    localStorage.setItem('lang', newLang)
  }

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

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])

  async function findTrip() {
    const response = await fetch(API_URL + '/api/driver/' + code + '/')
    if (response.ok) {
      setTrip(await response.json())
      setError('')
    } else {
      setTrip(null)
      setError(t.notFound)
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
      setError(data.error || t.tooMany)
    }
  }

  return (
    <div>
      <Background />
      <h1>Track Pilot AI</h1>
      <select
        className="language-select"
        value={lang}
        onChange={(e) => changeLang(e.target.value)}
      >
        <option value="it">Italiano</option>
        <option value="en">English</option>
        <option value="es">Español</option>
        <option value="ro">Română</option>
        <option value="sq">Shqip</option>
        <option value="de">Deutsch</option>
        <option value="fr">Français</option>
        <option value="pt">Português</option>
        <option value="id">Bahasa Indonesia</option>
        <option value="fil">Filipino</option>
        <option value="ja">日本語</option>
        <option value="ru">Русский</option>
        <option value="zh">中文</option>
        <option value="bn">বাংলা</option>
        <option value="hi">हिन्दी</option>
        <option value="ar">العربية</option>
      </select>
      {token ? (
        <>
          <button onClick={logout}>{t.logout}</button>
          <CreateTrip onCreated={loadTrips} t={t} />
          <TripList trips={trips} t={t} />
        </>
      ) : (
        <Login onLogin={handleLogin} t={t} />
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
              {trip.origin} → {trip.destination}
            </h2>
            <p>
              {t.status}:{' '}
              <StatusBadge status={trip.status} label={t[trip.status]} />
            </p>
            {trip.status === 'assigned' && (
              <button onClick={() => sendAction('start')}>{t.start}</button>
            )}
            {trip.status === 'started' && (
              <button onClick={() => sendAction('arrive')}>{t.arrive}</button>
            )}
            {trip.status === 'arrived' && (
              <button onClick={() => sendAction('finish')}>{t.finish}</button>
            )}
            {trip.started_at && (
              <p>
                {t.started}:{' '}
                {new Date(trip.started_at).toLocaleString(t.locale)}
              </p>
            )}
            {trip.arrived_at && (
              <p>
                {t.arrived}:{' '}
                {new Date(trip.arrived_at).toLocaleString(t.locale)}
              </p>
            )}
            {trip.finished_at && (
              <p>
                {t.finished}:{' '}
                {new Date(trip.finished_at).toLocaleString(t.locale)}
              </p>
            )}
            {trip.duration && (
              <p>
                {t.duration}: {trip.duration.split('.')[0]}
              </p>
            )}
          </div>
        )}
        {error && <p className="error">{error}</p>}
      </div>
      <Footer t={t} />
    </div>
  )
}

export default App
