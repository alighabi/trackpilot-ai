import { useEffect, useState } from 'react'
import { API_URL, authFetch } from './api'
import { CircleCheck, CirclePlus } from 'lucide-react'

const emptyLeg = { time: '', origin: '', destination: '' }

async function getVehicles() {
  const response = await authFetch(API_URL + '/api/vehicles/')
  if (!response.ok) return []
  return response.json()
}

function CreateTrip({ drivers, onCreated, t }) {
  const [driverId, setDriverId] = useState('')
  const [setup, setSetup] = useState('articulated')
  const [vehicleId, setVehicleId] = useState('')
  const [trailerId, setTrailerId] = useState('')
  const [vehicles, setVehicles] = useState([])
  const [day, setDay] = useState('')
  const [legs, setLegs] = useState([emptyLeg])
  const [createdCodes, setCreatedCodes] = useState([])
  const [error, setError] = useState('')

  const isArticulated = setup === 'articulated'
  const vehicleKind = isArticulated ? 'tractor' : setup
  const kindLabels = {
    tractor: t.kindTractor,
    truck: t.kindTruck,
    van: t.kindVan,
  }

  useEffect(() => {
    getVehicles().then(setVehicles)
  }, [])

  function refreshVehicles() {
    getVehicles().then(setVehicles)
  }

  function changeSetup(value) {
    setSetup(value)
    setVehicleId('')
    setTrailerId('')
  }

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
          trailer: isArticulated ? trailerId || null : null,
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
    setTrailerId('')
    setDay('')
    setError('')
    onCreated()
  }

  return (
    <div className="card">
      <h2 className="section-title">
        <CirclePlus size={24} color="#3b6d11" />
        {t.newTrip}
      </h2>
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
      <select value={setup} onChange={(e) => changeSetup(e.target.value)}>
        <option value="articulated">{t.articulated}</option>
        <option value="truck">{t.kindTruck}</option>
        <option value="tractor">{t.kindTractor}</option>
        <option value="van">{t.kindVan}</option>
      </select>
      <select
        value={vehicleId}
        onChange={(e) => setVehicleId(e.target.value)}
        onFocus={refreshVehicles}
        aria-label={kindLabels[vehicleKind]}
        title={kindLabels[vehicleKind]}
      >
        <option value="">
          {isArticulated ? kindLabels[vehicleKind] : t.plate}
        </option>
        {vehicles
          .filter((v) => v.kind === vehicleKind)
          .map((v) => (
            <option key={v.id} value={v.id}>
              {v.plate}
            </option>
          ))}
      </select>
      {isArticulated && (
        <select
          value={trailerId}
          onChange={(e) => setTrailerId(e.target.value)}
          onFocus={refreshVehicles}
          aria-label={t.kindTrailer}
          title={t.kindTrailer}
        >
          <option value="">{t.kindTrailer}</option>
          {vehicles
            .filter((v) => v.kind === 'trailer')
            .map((v) => (
              <option key={v.id} value={v.id}>
                {v.plate}
              </option>
            ))}
        </select>
      )}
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
      {createdCodes.length > 0 && (
        <div className="trip-created">
          <CircleCheck size={22} />
          {createdCodes.length > 1
            ? t.tripsCreated + ': ' + createdCodes.length
            : t.tripCreated}
        </div>
      )}
      {error && <p className="error">{t[error]}</p>}
    </div>
  )
}

export default CreateTrip
