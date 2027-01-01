import { useState, useEffect } from 'react'
import { API_URL, authFetch } from './api'
import FuelPump from './FuelPump'
import FuelSummary from './FuelSummary'

function FuelPanel({ t }) {
  const [stops, setStops] = useState([])

  useEffect(() => {
    async function load() {
      const response = await authFetch(API_URL + '/api/fuel/')
      if (response.ok) {
        const data = await response.json()
        setStops(Array.isArray(data) ? data : data.results || [])
      }
    }
    load()
    const id = setInterval(load, 30000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="card">
      <h2 className="section-title">
        <FuelPump size={28} />
        {t.fuelListTitle}
      </h2>
      <FuelSummary t={t} />
      {stops.length === 0 && (
        <div className="fuel-empty">
          <FuelPump size={36} />
          <strong>{t.noFuel}</strong>
          <span>{t.noFuelHint}</span>
        </div>
      )}
      <div className="fuel-list">
        {stops.slice(0, 20).map((s) => (
          <div className="fuel-item" key={s.id}>
            <div className="fuel-item-top">
              <span className="plate">
                <span className="plate-eu">I</span>
                <span className="plate-number">{s.vehicle_plate}</span>
              </span>
              <span className="fuel-item-litres">{Number(s.litres)} L</span>
            </div>
            <p className="fuel-item-who">
              {s.driver_name} ·{' '}
              {new Date(s.created_at).toLocaleString(t.locale, {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
            <div className="fuel-tags">
              {s.amount ? (
                <span className="fuel-tag">{Number(s.amount)} €</span>
              ) : null}
              {s.odometer_km ? (
                <span className="fuel-tag">{s.odometer_km} km</span>
              ) : null}
              {s.card ? <span className="fuel-tag">{s.card}</span> : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default FuelPanel
