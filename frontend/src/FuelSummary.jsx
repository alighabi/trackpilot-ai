import { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { API_URL, authFetch } from './api'

function monthText(date) {
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0')
}

function shiftMonth(month, delta) {
  const [year, number] = month.split('-').map(Number)
  return monthText(new Date(year, number - 1 + delta, 1))
}

function litresText(value) {
  return Number(value.toFixed(1))
}

function FuelSummary({ t }) {
  const [month, setMonth] = useState('')
  const [data, setData] = useState(null)

  useEffect(() => {
    async function load() {
      const response = await authFetch(
        API_URL + '/api/fuel-summary/?month=' + month,
      )
      if (response.ok) setData(await response.json())
    }
    load()
    const id = setInterval(load, 30000)
    return () => clearInterval(id)
  }, [month])

  if (!data) return null

  const [year, number] = data.month.split('-').map(Number)
  const label = new Date(year, number - 1, 1).toLocaleDateString(t.locale, {
    month: 'long',
    year: 'numeric',
  })
  const isCurrent = data.month >= monthText(new Date())

  return (
    <div className="fuel-summary">
      <div className="fuel-month">
        <button
          className="fuel-month-button"
          aria-label={t.prevMonth}
          onClick={() => setMonth(shiftMonth(data.month, -1))}
        >
          <ChevronLeft size={20} />
        </button>
        <strong>{label.charAt(0).toUpperCase() + label.slice(1)}</strong>
        <button
          className="fuel-month-button"
          aria-label={t.nextMonth}
          disabled={isCurrent}
          onClick={() => setMonth(shiftMonth(data.month, 1))}
        >
          <ChevronRight size={20} />
        </button>
      </div>
      <div className="fuel-totals">
        <div>
          <strong>{litresText(data.litres)} L</strong>
          <span>{t.fuelMonthLitres}</span>
        </div>
        <div>
          <strong>{data.amount ? data.amount.toFixed(2) + ' €' : '—'}</strong>
          <span>{t.fuelSpent}</span>
        </div>
        <div>
          <strong>{data.fills}</strong>
          <span>{t.fuelFills}</span>
        </div>
      </div>
      {data.vehicles.map((v) => (
        <div className="fuel-summary-row" key={v.plate}>
          <span className="plate">
            <span className="plate-eu">I</span>
            <span className="plate-number">{v.plate}</span>
          </span>
          <span>{litresText(v.litres)} L</span>
          <span>{v.amount ? v.amount.toFixed(2) + ' €' : '—'}</span>
          <span>{v.fills}×</span>
        </div>
      ))}
      {data.fills > 0 && (
        <p className="fuel-summary-note">{t.fuelAmountNote}</p>
      )}
    </div>
  )
}

export default FuelSummary
