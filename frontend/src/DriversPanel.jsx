import { useState } from 'react'
import { API_URL, authFetch } from './api'
import { Users } from 'lucide-react'

function formatCode(code) {
  return code.slice(0, 3) + '-' + code.slice(3)
}

function driverStatus(driverId, trips) {
  const mine = trips.filter((trip) => trip.driver === driverId)
  if (mine.some((trip) => trip.status === 'started')) return 'driverOnTrip'
  if (mine.some((trip) => trip.status === 'arrived')) return 'driverArrived'
  if (mine.some((trip) => trip.status === 'assigned')) return 'driverToStart'
  if (mine.length > 0) return 'driverDone'
  return 'driverFree'
}

function DriversPanel({ drivers, trips, onCreated, t }) {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [error, setError] = useState('')

  async function createDriver() {
    const response = await authFetch(API_URL + '/api/drivers/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ first_name: firstName, last_name: lastName }),
    })
    if (response.ok) {
      setFirstName('')
      setLastName('')
      setError('')
      onCreated()
    } else {
      setError('createFailed')
    }
  }

  return (
    <div className="card">
      <details>
        <summary className="all-trips-title section-title">
          <Users size={24} color="#534ab7" />
          {t.drivers} ({drivers.length})
        </summary>
        <input
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          placeholder={t.firstName}
        />
        <input
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          placeholder={t.lastName}
        />
        <button onClick={createDriver}>{t.addDriver}</button>
        {error && <p className="error">{t[error]}</p>}
        <ul className="driver-list">
          {drivers.map((d) => (
            <li key={d.id}>
              <span>
                {d.first_name} {d.last_name}
              </span>
              <span className="driver-status">
                {t[driverStatus(d.id, trips)]}
              </span>
              <strong>{formatCode(d.code)}</strong>
            </li>
          ))}
        </ul>
      </details>
    </div>
  )
}

export default DriversPanel
