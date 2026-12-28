import { useEffect, useState } from 'react'
import { API_URL, authFetch } from './api'

const emptyLeg = { time: '', origin: '', destination: '' }

async function getVehicles() {
  const response = await authFetch(API_URL + '/api/vehicles/')
  if (!response.ok) return []
  return response.json()
}

function CreateTrip({ drivers, onCreated, t }) {
  const [driverId, setDriverId] = useState('')
  const [vehicleId, setVehicleId] = useState('')
  const [vehicles, setVehicles] = useState([])
  const [day, setDay] = useState('')
  const [legs, setLegs] = useState([emptyLeg])
  const [createdCodes, setCreatedCodes] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    getVehicles().then(setVehicles)
  }, [])

  function updateLeg(index, field, value) {
    setLegs(
      legs.map((leg, i) => (i === index ? { ...leg, [field]: value } : leg)),
    )
  }

  function addLeg() {
    const last = legs[legs.length - 1]
    setLegs([...legs, { time: '', origin: last.destination, destination: '' }])
  }

  async function createTrips() {
    const codes = []
    for (const leg of legs) {
      const response = await authFetch(API_URL + '/api/trips/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origin: leg.origin,
          destination: leg.destination,
          driver: driverId || null,
          vehicle: vehicleId || null,
          planned_start:
            day && leg.time
              ? new Date(day + 'T' + leg.time).toISOString()
              : null,
        }),
      })
      if (!response.ok) {
        setCreatedCodes(codes)
        setError('createFailed')
        onCreated()
        return
      }
      const data = await response.json()
      codes.push(data.code)
    }
    setCreatedCodes(codes)
    setLegs([emptyLeg])
    setDriverId('')
    setVehicleId('')
    setDay('')
    setError('')
    onCreated()
  }

  return (
    <div className="card">
      <h2>{t.newTrip}</h2>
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
      <select
        value={vehicleId}
        onChange={(e) => setVehicleId(e.target.value)}
        onFocus={() => getVehicles().then(setVehicles)}
        aria-label={t.vehicle}
        title={t.vehicle}
      >
        <option value="">{t.noVehicle}</option>
        {vehicles.map((v) => (
          <option key={v.id} value={v.id}>
            {v.plate}
          </option>
        ))}
      </select>
      <input
        type="date"
        value={day}
        onChange={(e) => setDay(e.target.value)}
        aria-label={t.day}
        title={t.day}
      />
      {legs.map((leg, index) => (
        <div className="leg-row" key={index}>
          <input
            type="time"
            value={leg.time}
            onChange={(e) => updateLeg(index, 'time', e.target.value)}
            aria-label={t.time}
            title={t.time}
          />
          <input
            value={leg.origin}
            onChange={(e) => updateLeg(index, 'origin', e.target.value)}
            placeholder={t.origin}
          />
          <input
            value={leg.destination}
            onChange={(e) => updateLeg(index, 'destination', e.target.value)}
            placeholder={t.destination}
          />
        </div>
      ))}
      <button
        type="button"
        className="add-leg"
        onClick={addLeg}
        aria-label={t.addLeg}
        title={t.addLeg}
      >
        +
      </button>
      <button onClick={createTrips}>{t.create}</button>
      {createdCodes.map((code) => (
        <p key={code}>
          {t.tripCode}: {code}
        </p>
      ))}
      {error && <p className="error">{t[error]}</p>}
    </div>
  )
}

export default CreateTrip
