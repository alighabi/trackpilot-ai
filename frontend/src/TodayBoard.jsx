import { useState } from 'react'
import StatusBadge from './StatusBadge'
import DeleteTripButton from './DeleteTripButton'
import { CalendarDays } from 'lucide-react'

function dayOf(iso) {
  return iso ? new Date(iso).toLocaleDateString('sv-SE') : ''
}

function timeOf(iso, locale) {
  if (!iso) return '-'
  return new Date(iso).toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function compareRows(a, b) {
  const done = (a.status === 'finished') - (b.status === 'finished')
  if (done !== 0) return done
  return new Date(a.planned_start) - new Date(b.planned_start)
}

function TodayBoard({ trips, t, onDeleted }) {
  const [day, setDay] = useState(dayOf(new Date().toISOString()))
  const rows = trips
    .filter((trip) => dayOf(trip.planned_start) === day)
    .sort(compareRows)

  return (
    <div className="card">
      <h2 className="section-title">
        <CalendarDays size={24} color="#d85a30" />
        {t.todayTitle}
      </h2>

      <input
        type="date"
        value={day}
        onChange={(e) => setDay(e.target.value)}
        aria-label={t.day}
        title={t.day}
      />
      {rows.length === 0 && <p>{t.noTripsDay}</p>}
      <div className="today-list">
        {rows.map((trip) => (
          <div
            className="today-card"
            key={trip.id}
            style={{ opacity: trip.status === 'finished' ? 0.5 : 1 }}
          >
            <div className="today-card-top">
              <span className="today-time">
                {timeOf(trip.planned_start, t.locale)}
              </span>
              <span className="today-card-right">
                <StatusBadge status={trip.status} label={t[trip.status]} />
                <DeleteTripButton trip={trip} onDeleted={onDeleted} t={t} />
              </span>
            </div>
            <p className="today-route">
              {trip.origin} → {trip.destination}
            </p>
            <p className="today-who">
              {trip.driver_name || t.noDriver}
              {trip.started_at
                ? ' · ' + t.colStarted + ' ' + timeOf(trip.started_at, t.locale)
                : ''}
            </p>
            {trip.vehicle_plate && (
              <div className="today-plates">
                <span className="plate">
                  <span className="plate-eu">I</span>
                  <span className="plate-number">{trip.vehicle_plate}</span>
                </span>
                {trip.trailer_plate && (
                  <span className="today-trailer">+ {trip.trailer_plate}</span>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export default TodayBoard
