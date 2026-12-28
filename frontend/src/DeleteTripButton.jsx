import { Trash2 } from 'lucide-react'
import { API_URL, authFetch } from './api'

function DeleteTripButton({ trip, onDeleted, t }) {
  if (trip.status !== 'assigned') return null

  async function remove() {
    if (!window.confirm(t.confirmDeleteTrip)) return
    const response = await authFetch(API_URL + '/api/trips/' + trip.id + '/', {
      method: 'DELETE',
    })
    if (response.ok) onDeleted()
  }

  return (
    <button
      type="button"
      className="icon-button"
      onClick={remove}
      aria-label={t.deleteTrip}
      title={t.deleteTrip}
    >
      <Trash2 size={18} />
    </button>
  )
}

export default DeleteTripButton
