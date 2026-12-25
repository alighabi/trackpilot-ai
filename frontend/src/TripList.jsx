import StatusBadge from './StatusBadge'

function TripList({ trips, t }) {
  return (
    <div className="card">
      <h2>{t.allTrips}</h2>
      <ul>
        {trips.map((trip) => (
          <li key={trip.id}>
            {trip.planned_start && (
              <span className="trip-time">
                {new Date(trip.planned_start).toLocaleString(t.locale, {
                  dateStyle: 'short',
                  timeStyle: 'short',
                })}
              </span>
            )}
            {trip.code}: {trip.origin} → {trip.destination}{' '}
            <StatusBadge status={trip.status} label={t[trip.status]} />
            {trip.driver_name && (
              <span className="trip-driver">{trip.driver_name}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default TripList
