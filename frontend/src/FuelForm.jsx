import { useState } from 'react'
import { Fuel, Euro, Gauge, CreditCard, CircleCheck } from 'lucide-react'
import { API_URL } from './api'
import FuelPump from './FuelPump'

const vehicleIcons = { tractor: '🚛', truck: '🚚', van: '🚐' }

function FuelForm({ code, trip, t, country = 'I' }) {
  const [litres, setLitres] = useState('')
  const [amount, setAmount] = useState('')
  const [km, setKm] = useState('')
  const [card, setCard] = useState('')
  const [saved, setSaved] = useState(null)
  const [error, setError] = useState(false)

  async function save() {
    const body = { code, vehicle: trip.vehicle, litres }
    if (amount) body.amount = amount
    if (km) body.odometer_km = km
    if (card) body.card = card
    const response = await fetch(API_URL + '/api/driver-fuel/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (response.ok) {
      setSaved({
        litres,
        amount,
        km,
        time: new Date().toLocaleTimeString(t.locale, {
          hour: '2-digit',
          minute: '2-digit',
        }),
      })
      setError(false)
      setLitres('')
      setAmount('')
      setKm('')
      setCard('')
    } else {
      setSaved(null)
      setError(true)
    }
  }

  return (
    <div className="card">
      <h3 className="fuel-title">
        <FuelPump size={30} /> {t.fuelButton}
      </h3>
      {!trip && <p>{t.fuelNoVehicle}</p>}
      {trip && (
        <div className="fuel-form">
          <div className="plates">
            <span className="plate-icon">
              {vehicleIcons[trip.vehicle_kind] || ''}
            </span>
            <span className="plate">
              <span className="plate-eu">{country}</span>
              <span className="plate-number">{trip.vehicle_plate}</span>
            </span>
          </div>
          <label className="fuel-field">
            <Fuel size={18} />
            <input
              type="number"
              inputMode="decimal"
              value={litres}
              onChange={(e) => setLitres(e.target.value)}
              placeholder={t.fuelLitres}
            />
          </label>
          <label className="fuel-field">
            <Euro size={18} />
            <input
              type="number"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={t.fuelAmount}
            />
          </label>
          <label className="fuel-field">
            <Gauge size={18} />
            <input
              type="number"
              inputMode="numeric"
              value={km}
              onChange={(e) => setKm(e.target.value)}
              placeholder={t.fuelKm}
            />
          </label>
          <label className="fuel-field">
            <CreditCard size={18} />
            <input
              value={card}
              onChange={(e) => setCard(e.target.value)}
              placeholder={t.fuelCard}
            />
          </label>
          <button type="button" onClick={save}>
            {t.fuelSave}
          </button>
        </div>
      )}
      {error && <p className="fuel-msg error">{t.fuelError}</p>}
      {saved && (
        <div className="fuel-receipt">
          <div className="fuel-receipt-title">
            <CircleCheck size={24} />
            {t.fuelSaved}
            <span className="fuel-receipt-time">{saved.time}</span>
          </div>
          <div className="fuel-receipt-row">
            <span>{t.fuelLitres}</span>
            <strong>{saved.litres} L</strong>
          </div>
          {saved.amount && (
            <div className="fuel-receipt-row">
              <span>{t.fuelAmount}</span>
              <strong>{saved.amount} €</strong>
            </div>
          )}
          {saved.km && (
            <div className="fuel-receipt-row">
              <span>{t.fuelKm}</span>
              <strong>{saved.km} km</strong>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default FuelForm
