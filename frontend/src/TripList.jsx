import { useState } from 'react'
import { CalendarRange, ChevronLeft, ChevronRight } from 'lucide-react'
import StatusBadge from './StatusBadge'
import DeleteTripButton from './DeleteTripButton'

function dateKey(date) {
  return date.toLocaleDateString('sv-SE')
}

function dayKey(trip) {
  if (!trip.planned_start) return ''
  return dateKey(new Date(trip.planned_start))
}

function mondayOf(date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d
}

function groupTrips(trips) {
  const days = {}
  for (const trip of trips) {
    const day = dayKey(trip)
    const driver = trip.driver_name || ''
    days[day] = days[day] || {}
    days[day][driver] = days[day][driver] || []
    days[day][driver].push(trip)
  }
  return days
}

function byTime(a, b) {
  return new Date(a.planned_start || 0) - new Date(b.planned_start || 0)
}

function TripList({ trips, t, onDeleted }) {
  const [weekStart, setWeekStart] = useState(mondayOf(new Date()))
  const days = groupTrips(trips)

  const weekKeys = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart)
    d.setDate(d.getDate() + i)
    return dateKey(d)
  })
  const shownDays = Object.keys(days)
    .filter((day) => weekKeys.includes(day))
    .sort()
  if (days['']) shownDays.push('')

  function moveWeek(step) {
    const d = new Date(weekStart)
    d.setDate(d.getDate() + step * 7)
    setWeekStart(d)
  }

  function shortDate(key) {
    return new Date(key + 'T00:00').toLocaleDateString(t.locale, {
      day: 'numeric',
      month: 'short',
    })
  }

  return (
    <div className="card">
      <details>
        <summary className="all-trips-title section-title">
          <CalendarRange size={24} color="#0f6e56" />
          {t.weekTrips}
        </summary>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            margin: '12px 0',
          }}
        >
          <button
            type="button"
            onClick={() => moveWeek(-1)}
            aria-label={t.prevWeek}
            title={t.prevWeek}
          >
            <ChevronLeft size={18} />
          </button>
          <strong>
            {shortDate(weekKeys[0])} - {shortDate(weekKeys[6])}
          </strong>
          <button
            type="button"
            onClick={() => moveWeek(1)}
            aria-label={t.nextWeek}
            title={t.nextWeek}
          >
            <ChevronRight size={18} />
          </button>
        </div>
        {shownDays.length === 0 && <p>{t.noTripsWeek}</p>}
        {shownDays.map((day) => (
          <section key={day}>
            <h3 className="trip-day">
              {day
                ? new Date(day + 'T00:00').toLocaleDateString(t.locale, {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                  })
                : t.noTime}
            </h3>
            {Object.keys(days[day])
              .sort()
              .map((driver) => (
                <div key={driver}>
                  <h4 className="trip-driver-title">{driver || t.noDriver}</h4>
                  <div className="trip-table-wrap">
                    <table className="trip-table trip-table-board">
                      <thead>
                        <tr>
                          <th>{t.time}</th>
                          <th>{t.route}</th>
                          <th>{t.status}</th>
                          <th>{t.tripCode}</th>
                          <th>{t.vehicle}</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {days[day][driver].sort(byTime).map((trip) => (
                          <tr key={trip.id}>
                            <td>
                              {trip.planned_start
                                ? new Date(
                                    trip.planned_start,
                                  ).toLocaleTimeString(t.locale, {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : '-'}
                            </td>
                            <td>
                              {trip.origin} → {trip.destination}
                            </td>
                            <td>
                              <StatusBadge
                                status={trip.status}
                                label={t[trip.status]}
                              />
                            </td>
                            <td>{trip.code}</td>
                            <td>
                              {[trip.vehicle_plate, trip.trailer_plate]
                                .filter(Boolean)
                                .join(' + ')}
                            </td>
                            <td>
                              <DeleteTripButton
                                trip={trip}
                                onDeleted={onDeleted}
                                t={t}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
          </section>
        ))}
      </details>
    </div>
  )
}

export default TripList
