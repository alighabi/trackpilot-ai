import { useState } from 'react'
import { Mail } from 'lucide-react'
import { API_URL, authFetch } from './api'
import VoiceRecorder from './VoiceRecorder'

function formatCode(code) {
  return code.slice(0, 3) + '-' + code.slice(3)
}

function driverStatus(driverId, trips) {
  const mine = trips.filter((trip) => trip.driver === driverId)
  if (mine.some((trip) => trip.status === 'started')) return 'driverOnTrip'
  if (mine.some((trip) => trip.status === 'arrived')) return 'driverArrived'
  if (mine.some((trip) => trip.status === 'assigned')) return 'driverToStart'
  if (mine.length > 0) return 'driverDone'
  return 'driverFree'
}

function DriversPanel({ drivers, trips, onCreated, t }) {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [error, setError] = useState('')
  const [messageDriver, setMessageDriver] = useState(null)
  const [messageText, setMessageText] = useState('')
  const [voiceBlob, setVoiceBlob] = useState(null)
  const [messageError, setMessageError] = useState('')

  async function createDriver() {
    const response = await authFetch(API_URL + '/api/drivers/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ first_name: firstName, last_name: lastName }),
    })
    if (response.ok) {
      setFirstName('')
      setLastName('')
      setError('')
      onCreated()
    } else {
      setError('createFailed')
    }
  }

  function openMessage(driver) {
    setMessageDriver(driver)
    setMessageText('')
    setVoiceBlob(null)
    setMessageError('')
  }

  async function sendMessage() {
    const body = new FormData()
    body.append('text', messageText)
    if (voiceBlob) {
      const name = voiceBlob.type.includes('mp4') ? 'voice.mp4' : 'voice.webm'
      body.append('audio', voiceBlob, name)
    }
    const response = await authFetch(
      API_URL + '/api/drivers/' + messageDriver.id + '/message/',
      { method: 'POST', body },
    )
    if (response.ok) {
      setMessageDriver(null)
    } else {
      setMessageError('createFailed')
    }
  }

  return (
    <div className="card">
      <h2>{t.drivers}</h2>
      <input
        value={firstName}
        onChange={(e) => setFirstName(e.target.value)}
        placeholder={t.firstName}
      />
      <input
        value={lastName}
        onChange={(e) => setLastName(e.target.value)}
        placeholder={t.lastName}
      />
      <button onClick={createDriver}>{t.addDriver}</button>
      {error && <p className="error">{t[error]}</p>}
      <ul className="driver-list">
        {drivers.map((d) => (
          <li key={d.id}>
            <span>
              {d.first_name} {d.last_name}
            </span>
            <span className="driver-status">
              {t[driverStatus(d.id, trips)]}
            </span>
            <strong>{formatCode(d.code)}</strong>
            <button
              type="button"
              className="icon-button"
              onClick={() => openMessage(d)}
              aria-label={t.messageTo + ' ' + d.first_name}
              title={t.messageTo + ' ' + d.first_name}
            >
              <Mail size={18} />
            </button>
          </li>
        ))}
      </ul>
      {messageDriver && (
        <div className="modal-backdrop" onClick={() => setMessageDriver(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="modal-close"
              onClick={() => setMessageDriver(null)}
              aria-label={t.closeWindow}
            >
              ×
            </button>
            <h3>
              {t.messageTo} {messageDriver.first_name} {messageDriver.last_name}
            </h3>
            <textarea
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder={t.writeMessage}
              maxLength={300}
              rows={4}
            />
            <VoiceRecorder onChange={setVoiceBlob} t={t} />
            <button
              onClick={sendMessage}
              disabled={!messageText.trim() && !voiceBlob}
            >
              {t.sendMessage}
            </button>
            {messageError && <p className="error">{t[messageError]}</p>}
          </div>
        </div>
      )}
    </div>
  )
}

export default DriversPanel
