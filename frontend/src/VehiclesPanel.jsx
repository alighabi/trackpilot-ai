import { useState, useEffect } from 'react'
import { Trash2, Truck } from 'lucide-react'
import { API_URL, authFetch } from './api'

const KINDS = ['tractor', 'trailer', 'truck', 'van']
const KIND_KEYS = {
  tractor: 'kindTractor',
  trailer: 'kindTrailer',
  truck: 'kindTruck',
  van: 'kindVan',
}

function VehiclesPanel({ t }) {
  const [vehicles, setVehicles] = useState([])
  const [plate, setPlate] = useState('')
  const [kind, setKind] = useState('truck')
  const [error, setError] = useState('')

  async function loadVehicles() {
    const response = await authFetch(API_URL + '/api/vehicles/')
    if (response.ok) {
      const data = await response.json()
      setVehicles(Array.isArray(data) ? data : data.results)
    }
  }

  useEffect(() => {
    loadVehicles()
  }, [])

  async function createVehicle() {
    const response = await authFetch(API_URL + '/api/vehicles/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plate: plate, kind: kind }),
    })
    if (response.ok) {
      setPlate('')
      setError('')
      loadVehicles()
    } else {
      setError('createFailed')
    }
  }

  async function deleteVehicle(id) {
    const response = await authFetch(API_URL + '/api/vehicles/' + id + '/', {
      method: 'DELETE',
    })
    if (response.ok) loadVehicles()
  }

  return (
    <div className="card">
      <details>
        <summary className="all-trips-title section-title">
          <Truck size={24} color="#185fa5" />
          {t.vehicles} ({vehicles.length})
        </summary>
        <input
          value={plate}
          onChange={(e) => setPlate(e.target.value)}
          placeholder={t.plate}
          maxLength={15}
        />
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value)}
          aria-label={t.vehicleKind}
        >
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {t[KIND_KEYS[k]]}
            </option>
          ))}
        </select>
        <button onClick={createVehicle}>{t.addVehicle}</button>
        {error && <p className="error">{t[error]}</p>}
        <ul className="driver-list">
          {vehicles.length === 0 && <li>{t.noVehicles}</li>}
          {vehicles.map((v) => (
            <li key={v.id}>
              <strong>{v.plate}</strong>
              <span className="driver-status">{t[KIND_KEYS[v.kind]]}</span>
              <button
                type="button"
                className="icon-button"
                onClick={() => deleteVehicle(v.id)}
                aria-label={t.deleteVehicle}
                title={t.deleteVehicle}
              >
                <Trash2 size={18} />
              </button>
            </li>
          ))}
        </ul>
      </details>
    </div>
  )
}

export default VehiclesPanel
