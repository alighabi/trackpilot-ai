import StatusBadge from './StatusBadge'

function dayKey(trip) {
  if (!trip.planned_start) return ''
  return new Date(trip.planned_start).toLocaleDateString('sv-SE')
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

function compareDays(a, b) {
  if (a === '') return 1
  if (b === '') return -1
  return a.localeCompare(b)
}

function TripList({ trips, t }) {
  const days = groupTrips(trips)

  return (
    <div className="card">
      <details>
        <summary className="all-trips-title">{t.allTrips}</summary>
        {Object.keys(days)
          .sort(compareDays)
          .map((day) => (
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
                    <h4 className="trip-driver-title">
                      {driver || t.noDriver}
                    </h4>
                    <div className="trip-table-wrap">
                      <table className="trip-table trip-table-company">
                        <thead>
                          <tr>
                            <th>{t.time}</th>
                            <th>{t.route}</th>
                            <th>{t.status}</th>
                            <th>{t.tripCode}</th>
                            <th>{t.vehicle}</th>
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
                                  : '—'}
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
