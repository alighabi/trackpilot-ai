import { useState } from 'react'
import { API_URL } from './api'

function CreateTrip({ onCreated, token, t }) {
  const [origin, setOrigin] = useState('')
  const [destination, setDestination] = useState('')
  const [createdCode, setCreatedCode] = useState('')
  const [error, setError] = useState('')

  async function createTrip() {
    const response = await fetch(API_URL + '/api/trips/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Token ' + token,
      },
      body: JSON.stringify({ origin, destination }),
    })

    const data = await response.json()
    if (response.ok) {
      setCreatedCode(data.code)
      setOrigin('')
      setDestination('')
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
