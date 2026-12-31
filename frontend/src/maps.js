// Google Maps links for a trip.
// Links opened in a mobile browser accept at most 3 intermediate stops
// (waypoints), so one link covers up to 4 points: 3 waypoints + the
// final destination.
export const MAX_POINTS = 4

function mapsUrl(destination, waypoints = []) {
  let url =
    'https://www.google.com/maps/dir/?api=1&destination=' +
    encodeURIComponent(destination) +
    '&travelmode=driving'
  if (waypoints.length > 0) {
    url +=
      '&waypoints=' + waypoints.map((w) => encodeURIComponent(w)).join('%7C')
  }
  return url
}

export function placeUrl(address) {
  return mapsUrl(address)
}

function routePoints(trip, depotAddress) {
  const stops = trip.stops || []
  if (stops.length === 0) return []
  const points = stops
    .filter((stop) => !stop.arrived_at)
    .map((stop) => stop.address)
  if (depotAddress) points.push(depotAddress)
  return points
}

export function isLongRoute(trip, depotAddress) {
  return routePoints(trip, depotAddress).length > MAX_POINTS
}

export function tripRouteUrl(trip, depotAddress) {
  const points = routePoints(trip, depotAddress)
  if (points.length === 0) return mapsUrl(trip.destination)
  const used = points.slice(0, MAX_POINTS)
  return mapsUrl(used[used.length - 1], used.slice(0, -1))
}

export function needsTruckNote(trip) {
  return (
    Boolean(trip.trailer_plate) ||
    trip.vehicle_kind === 'truck' ||
    trip.vehicle_kind === 'tractor'
  )
}

export function nextStop(trip) {
  return (trip.stops || []).find((stop) => !stop.arrived_at)
}
