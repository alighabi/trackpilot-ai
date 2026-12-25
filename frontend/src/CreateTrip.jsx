import { useState } from 'react'
import { API_URL, authFetch } from './api'

function CreateTrip({ drivers, onCreated, t }) {
  const [origin, setOrigin] = useState('')
  const [destination, setDestination] = useState('')
  const [driverId, setDriverId] = useState('')
  const [createdCode, setCreatedCode] = useState('')
  const [error, setError] = useState('')

  async function createTrip() {
    const response = await authFetch(API_URL + '/api/trips/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        origin,
        destination,
        driver: driverId || null,
      }),
    })
    const data = await response.json()
    if (response.ok) {
      setCreatedCode(data.code)
      setOrigin('')
      setDestination('')
      setDriverId('')
      setError('')
      onCreated()
    } else {
      setError('createFailed')
    }
  }

  return (
    <div className="card">
      <h2>{t.newTrip}</h2>
      <input
        value={origin}
        onChange={(e) => setOrigin(e.target.value)}
        placeholder={t.origin}
      />
      <input
        value={destination}
        onChange={(e) => setDestination(e.target.value)}
        placeholder={t.destination}
      />
      <select value={driverId} onChange={(e) => setDriverId(e.target.value)}>
        <option value="">{t.noDriver}</option>
        {drivers
          .filter((d) => d.active)
          .map((d) => (
            <option key={d.id} value={d.id}>
              {d.first_name} {d.last_name}
            </option>
          ))}
      </select>
      <button onClick={createTrip}>{t.create}</button>
      {createdCode && (
        <p>
          {t.tripCode}: {createdCode}
        </p>
      )}
      {error && <p className="error">{t[error]}</p>}
    </div>
  )
}

export default CreateTrip
