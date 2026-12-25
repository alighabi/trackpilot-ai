import { useEffect, useState } from 'react'
import { API_URL, authFetch } from './api'

function formatCode(code) {
  return code.slice(0, 3) + '-' + code.slice(3)
}

function DriversPanel({ t }) {
  const [drivers, setDrivers] = useState([])
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [error, setError] = useState('')

  async function loadDrivers() {
    const response = await authFetch(API_URL + '/api/drivers/')
    if (response.ok) {
      setDrivers(await response.json())
    }
  }

  useEffect(() => {
    loadDrivers()
  }, [])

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
      loadDrivers()
    } else {
      setError('createFailed')
    }
  }

  return (
    <div className="card">
      <h2>{t.drivers}</h2>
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
            <strong>{formatCode(d.code)}</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default DriversPanel
