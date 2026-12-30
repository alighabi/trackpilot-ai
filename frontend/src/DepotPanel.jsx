import { useState, useEffect } from 'react'
import { Check, Warehouse } from 'lucide-react'
import { API_URL, authFetch } from './api'

function DepotPanel({ depot, onSaved, t }) {
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setName(depot.name)
    setAddress(depot.address)
    setPhone(depot.phone)
  }, [depot])

  async function save(event) {
    event.preventDefault()
    setSaved(false)
    const response = await authFetch(API_URL + '/api/me/', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        depot_name: name,
        depot_address: address,
        depot_phone: phone,
      }),
    })
    if (response.ok) {
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
      onSaved()
    }
  }

  return (
    <div className="card">
      <details>
        <summary className="all-trips-title section-title">
          <Warehouse size={24} color="#ba7517" />
          {t.depotTitle}
        </summary>
        <p className="depot-hint">{t.depotHint}</p>
        <form className="depot-form" onSubmit={save}>
          <label className="depot-field">
            {t.depotName}
            <input
              value={name}
              maxLength={100}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="depot-field">
            {t.depotAddress}
            <input
              value={address}
              maxLength={200}
              onChange={(e) => setAddress(e.target.value)}
            />
          </label>
          <label className="depot-field">
            {t.depotPhone}
            <input
              type="tel"
              value={phone}
              maxLength={30}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
          <button type="submit">
            {saved ? (
              <>
                <Check size={18} />
                {t.depotSaved}
              </>
            ) : (
              t.depotSave
            )}
          </button>
        </form>
      </details>
    </div>
  )
}

export default DepotPanel
