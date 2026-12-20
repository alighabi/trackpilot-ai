import StatusBadge from './StatusBadge'

function TripList({ trips, t }) {
  return (
    <div className="card">
      <h2>{t.allTrips}</h2>
      <ul>
        {trips.map((trip) => (
          <li key={trip.id}>
            {trip.code}: {trip.origin} → {trip.destination}{' '}
            <StatusBadge status={trip.status} label={t[trip.status]} />
          </li>
        ))}
      </ul>
    </div>
  )
}

export default TripList
