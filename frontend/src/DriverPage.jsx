import { useState } from 'react'
import StatusBadge from './StatusBadge'
import { API_URL } from './api'
import TopLeft from './TopLeft'

function getPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('no-gps'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      reject,
      { enableHighAccuracy: true, timeout: 15000 },
    )
  })
}

function DriverPage({ t }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [trip, setTrip] = useState(null)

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

  async function sendAction(action, body) {
    const response = await fetch(
      API_URL + '/api/driver/' + code + '/' + action + '/',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body || {}),
      },
    )

    const data = await response.json()
    if (response.ok) {
      setTrip(data)
      setError('')
    } else {
      setError(data.error || t.tooMany)
    }
  }

  async function startTrip() {
    let position
    try {
      position = await getPosition()
    } catch {
      setError(t.gpsRequired)
      return
    }
    sendAction('start', position)
  }

  return (
    <div>
      <header className="page-header">
        <TopLeft t={t} />
      </header>

      <div className="card">
        <h2>{t.driver}</h2>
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
              <button onClick={startTrip}>{t.start}</button>
            )}
            {trip.status === 'started' && (
              <button onClick={() => sendAction('arrive')}>{t.arrive}</button>
            )}
            {trip.status === 'arrived' && (
              <button onClick={() => sendAction('finish')}>{t.finish}</button>
            )}
            {trip.status === 'started' && (
              <a
                className="route-button"
                href={
                  'https://www.google.com/maps/dir/?api=1&destination=' +
                  encodeURIComponent(trip.destination) +
                  '&travelmode=driving'
                }
                target="_blank"
                rel="noreferrer"
              >
                {t.openRoute}
              </a>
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
    </div>
  )
}

export default DriverPage
