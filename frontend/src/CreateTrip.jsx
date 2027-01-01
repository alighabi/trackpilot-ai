import { useEffect, useState } from 'react'
import { API_URL, authFetch } from './api'
import { CircleCheck, CirclePlus, Trash2 } from 'lucide-react'

const emptyStop = { name: '', address: '', phone: '' }

async function getVehicles() {
  const response = await authFetch(API_URL + '/api/vehicles/')
  if (!response.ok) return []
  return response.json()
}

async function getStopBook() {
  const response = await authFetch(API_URL + '/api/stop-book/')
  if (!response.ok) return []
  return response.json()
}

function CreateTrip({ drivers, depot, onCreated, t }) {
  const [driverId, setDriverId] = useState('')
  const [setup, setSetup] = useState('articulated')
  const [vehicleId, setVehicleId] = useState('')
  const [trailerId, setTrailerId] = useState('')
  const [vehicles, setVehicles] = useState([])
  const [day, setDay] = useState('')
  const [startTime, setStartTime] = useState('')
  const [stops, setStops] = useState([emptyStop])
  const [book, setBook] = useState([])
  const [created, setCreated] = useState(false)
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
    getStopBook().then(setBook)
  }, [])

  function refreshVehicles() {
    getVehicles().then(setVehicles)
  }
  function changeSetup(value) {
    setSetup(value)
    setVehicleId('')
    setTrailerId('')
  }

  function updateStop(index, field, value) {
    setStops(
      stops.map((stop, i) =>
        i === index ? { ...stop, [field]: value } : stop,
      ),
    )
  }

  function fillFromBook(index) {
    const stop = stops[index]
    if (stop.address || stop.phone) return
    const saved = book.find(
      (entry) => entry.name.toLowerCase() === stop.name.trim().toLowerCase(),
    )
    if (!saved) return
    setStops(
      stops.map((item, i) =>
        i === index
          ? { ...item, address: saved.address, phone: saved.phone }
          : item,
      ),
    )
  }

  function addStop() {
    setStops([...stops, emptyStop])
  }

  function removeStop(index) {
    setStops(stops.filter((stop, i) => i !== index))
  }

  async function createTrip() {
    const clean = stops.map((stop) => ({
      name: stop.name.trim(),
      address: stop.address.trim(),
      phone: stop.phone.trim(),
    }))
    if (clean.some((stop) => !stop.name || !stop.address)) {
      setCreated(false)
      setError('stopsRequired')
      return
    }
    const response = await authFetch(API_URL + '/api/trips/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        origin: depot.name || depot.address || t.depotTitle,
        destination: clean
          .map((stop) => stop.name)
          .join(' → ')
          .slice(0, 100),
        driver: driverId || null,
        vehicle: vehicleId || null,
        trailer: isArticulated ? trailerId || null : null,
        planned_start:
          day && startTime
            ? new Date(day + 'T' + startTime).toISOString()
            : null,
        stops: clean,
      }),
    })
    if (!response.ok) {
      setCreated(false)
      setError('createFailed')
      return
    }
    setCreated(true)
    setStops([emptyStop])
    setDriverId('')
    setVehicleId('')
    setTrailerId('')
    setDay('')
    setStartTime('')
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
      <input
        type="time"
        value={startTime}
        onChange={(e) => setStartTime(e.target.value)}
        aria-label={t.time}
        title={t.time}
      />

      <datalist id="stop-names">
        {book.map((entry) => (
          <option key={entry.name} value={entry.name} />
        ))}
      </datalist>
      {stops.map((stop, index) => (
        <div className="stop-row" key={index}>
          <span className="stop-number">{index + 1}</span>
          <div className="stop-fields">
            <input
              value={stop.name}
              maxLength={100}
              onChange={(e) => updateStop(index, 'name', e.target.value)}
              placeholder={t.stopName}
              list="stop-names"
              onBlur={() => fillFromBook(index)}
            />
            <input
              value={stop.address}
              maxLength={200}
              onChange={(e) => updateStop(index, 'address', e.target.value)}
              placeholder={t.stopAddress}
            />
            <input
              type="tel"
              value={stop.phone}
              maxLength={30}
              onChange={(e) => updateStop(index, 'phone', e.target.value)}
              placeholder={t.stopPhone}
            />
          </div>
          {stops.length > 1 && (
            <button
              type="button"
              className="remove-stop"
              onClick={() => removeStop(index)}
              aria-label={t.removeStop}
              title={t.removeStop}
            >
              <Trash2 size={18} />
            </button>
          )}
        </div>
      ))}
      <button
        type="button"
        className="add-leg"
        onClick={addStop}
        aria-label={t.addStop}
        title={t.addStop}
      >
        +
      </button>
      <button onClick={createTrip}>{t.create}</button>
      {created && (
        <div className="trip-created">
          <CircleCheck size={22} />
          {t.tripCreated}
        </div>
      )}
      {error && <p className="error">{t[error]}</p>}
    </div>
  )
}

export default CreateTrip
