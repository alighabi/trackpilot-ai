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

function plates(trip) {
  return [trip.vehicle_plate, trip.trailer_plate].filter(Boolean).join(' + ')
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
      {rows.length === 0 ? (
        <p>{t.noTripsDay}</p>
      ) : (
        <div className="trip-table-wrap">
          <table className="trip-table trip-table-board">
            <thead>
              <tr>
                <th>{t.time}</th>
                <th>{t.colDriver}</th>
                <th>{t.route}</th>
                <th>{t.vehicle}</th>
                <th>{t.status}</th>
                <th>{t.colStarted}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((trip) => (
                <tr
                  key={trip.id}
                  style={{ opacity: trip.status === 'finished' ? 0.5 : 1 }}
                >
                  <td>{timeOf(trip.planned_start, t.locale)}</td>
                  <td>{trip.driver_name || t.noDriver}</td>
                  <td>
                    {trip.origin} → {trip.destination}
                  </td>
                  <td>{plates(trip)}</td>
                  <td>
                    <StatusBadge status={trip.status} label={t[trip.status]} />
                  </td>
                  <td>{timeOf(trip.started_at, t.locale)}</td>
                  <td>
                    <DeleteTripButton trip={trip} onDeleted={onDeleted} t={t} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default TodayBoard
