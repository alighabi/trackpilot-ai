import { useState, useEffect } from 'react'
import StatusBadge from './StatusBadge'
import { Eye, EyeOff, Bell, Mic, Phone, Warehouse } from 'lucide-react'
import { API_URL } from './api'
import TopLeft from './TopLeft'
import VoicePlayer from './VoicePlayer'
import VoiceRecorder from './VoiceRecorder'
import FuelForm from './FuelForm'
import {
  isLongRoute,
  needsTruckNote,
  nextStop,
  placeUrl,
  tripRouteUrl,
} from './maps'

const vehicleIcons = { tractor: '🚛', truck: '🚚', van: '🚐' }

function vehicleIcon(trip) {
  if (trip.trailer_plate) return '🚛'
  return vehicleIcons[trip.vehicle_kind] || ''
}

function dayKey(trip) {
  if (!trip.planned_start) return ''
  return new Date(trip.planned_start).toLocaleDateString('sv-SE')
}

function pickFuelTrip(trips) {
  const open = trips.filter((x) => x.vehicle && x.status !== 'finished')
  const active = open.find((x) => x.status !== 'assigned')
  if (active) return active
  const today = new Date().toLocaleDateString('sv-SE')
  return open.find((x) => dayKey(x) === today) || null
}

function getPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('no-gps'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      reject,
      { enableHighAccuracy: true, timeout: 15000 },
    )
  })
}

let audioContext = null

function unlockSound() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  if (!AudioCtx) return
  if (!audioContext) audioContext = new AudioCtx()
  if (audioContext.state === 'suspended') audioContext.resume()
}

function playRing() {
  if (audioContext) {
    const now = audioContext.currentTime
    for (const offset of [0, 0.3]) {
      const osc = audioContext.createOscillator()
      const gain = audioContext.createGain()
      osc.frequency.value = 880
      gain.gain.setValueAtTime(0.3, now + offset)
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.25)
      osc.connect(gain)
      gain.connect(audioContext.destination)
      osc.start(now + offset)
      osc.stop(now + offset + 0.25)
    }
  }
  if (navigator.vibrate) navigator.vibrate([200, 100, 200])
}

function messageLabel(text, t) {
  const quick = {
    'quick:ok': '👍 ' + t.quickOk,
    'quick:late': '⏱️ ' + t.quickLate,
    'quick:problem': '⚠️ ' + t.quickProblem,
  }
  return quick[text] || text
}

function DriverPage({ t }) {
  const [code, setCode] = useState('')
  const [profile, setProfile] = useState(null)
  const [showCode, setShowCode] = useState(false)
  const [showMessages, setShowMessages] = useState(false)
  const [replyBlob, setReplyBlob] = useState(null)
  const [recorderKey, setRecorderKey] = useState(0)
  const [error, setError] = useState('')

  const loggedIn = profile !== null
  const unread = profile ? profile.unread : 0

  useEffect(() => {
    if (unread === 0 || showMessages) return
    playRing()
    const id = setInterval(playRing, 4000)
    return () => clearInterval(id)
  }, [unread, showMessages])

  useEffect(() => {
    if (!loggedIn) return
    const id = setInterval(async () => {
      const response = await fetch(API_URL + '/api/driver-profile/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      })
      if (response.ok) {
        setProfile(await response.json())
      }
    }, 30000)
    return () => clearInterval(id)
  }, [loggedIn, code])

  async function loadAudio(messageId) {
    const response = await fetch(
      API_URL + '/api/driver-messages/' + messageId + '/audio/',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      },
    )
    if (!response.ok) throw new Error('audio')
    return response.blob()
  }

  async function loadProfile() {
    unlockSound()
    const response = await fetch(API_URL + '/api/driver-profile/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    })
    if (response.ok) {
      setProfile(await response.json())
      setError('')
    } else {
      setProfile(null)
      setError(response.status === 429 ? t.tooMany : t.codeInvalid)
    }
  }

  async function sendAction(tripCode, action, body) {
    const response = await fetch(
      API_URL + '/api/driver/' + tripCode + '/' + action + '/',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body || {}),
      },
    )
    if (response.ok) {
      await loadProfile()
    } else {
      const data = await response.json()
      setError(data.error || t.tooMany)
    }
  }

  async function startTrip(trip) {
    let position
    try {
      position = await getPosition()
    } catch {
      setError(t.gpsRequired)
      return
    }
    sendAction(trip.code, 'start', position)
  }

  async function toggleMessages() {
    const opening = !showMessages
    setShowMessages(opening)
    if (opening && profile.unread > 0) {
      await fetch(API_URL + '/api/driver-messages/read/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      })
      setProfile({ ...profile, unread: 0 })
    }
  }

  async function sendReply(text) {
    const body = new FormData()
    body.append('code', code)
    if (text) body.append('text', text)
    if (replyBlob) {
      const name = replyBlob.type.includes('mp4') ? 'voice.mp4' : 'voice.webm'
      body.append('audio', replyBlob, name)
    }
    const response = await fetch(API_URL + '/api/driver-messages/send/', {
      method: 'POST',
      body,
    })
    if (response.ok) {
      setReplyBlob(null)
      setRecorderKey(recorderKey + 1)
      await loadProfile()
    } else {
      setError(response.status === 429 ? t.tooMany : t.codeInvalid)
    }
  }

  function leave() {
    setProfile(null)
    setCode('')
    setError('')
    setShowMessages(false)
  }

  const days = {}
  if (profile) {
    for (const trip of profile.trips) {
      const day = dayKey(trip)
      days[day] = days[day] || []
      days[day].push(trip)
    }
  }

  return (
    <div>
      <header className="page-header driver-header">
        <TopLeft t={t} />
        {profile && (
          <>
            <div className="bell-box">
              <button
                type="button"
                className="bell-button"
                onClick={toggleMessages}
                aria-label={t.messages}
                title={t.messages}
              >
                <Bell
                  size={22}
                  className={profile.unread > 0 ? 'bell-ring' : ''}
                />
                {profile.unread > 0 && (
                  <span className="bell-badge">{profile.unread}</span>
                )}
              </button>
            </div>
            {showMessages && (
              <div className="messages-panel">
                <h3>{t.messages}</h3>
                <div className="reply-box">
                  <div className="quick-replies">
                    <button
                      type="button"
                      className="quick-reply"
                      onClick={() => sendReply('quick:ok')}
                    >
                      👍 {t.quickOk}
                    </button>
                    <button
                      type="button"
                      className="quick-reply"
                      onClick={() => sendReply('quick:late')}
                    >
                      ⏱️ {t.quickLate}
                    </button>
                    <button
                      type="button"
                      className="quick-reply"
                      onClick={() => sendReply('quick:problem')}
                    >
                      ⚠️ {t.quickProblem}
                    </button>
                  </div>
                  <VoiceRecorder
                    key={recorderKey}
                    onChange={setReplyBlob}
                    t={t}
                  />
                  {replyBlob && (
                    <button type="button" onClick={() => sendReply('')}>
                      {t.sendMessage}
                    </button>
                  )}
                </div>
                {profile.messages.length === 0 && <p>{t.noMessages}</p>}
                {profile.messages.map((m) => (
                  <div
                    key={m.id}
                    className={
                      'message-item ' +
                      (m.sender === 'driver' ? 'mine' : 'theirs') +
                      (!m.read && m.sender === 'company' ? ' new' : '')
                    }
                  >
                    <small>
                      {m.has_audio && <Mic size={14} />}
                      {new Date(m.created_at).toLocaleString(t.locale, {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </small>
                    {m.text && <p>{messageLabel(m.text, t)}</p>}
                    {m.has_audio && (
                      <VoicePlayer load={() => loadAudio(m.id)} t={t} />
                    )}
                  </div>
                ))}
              </div>
            )}
            <div className="driver-id">
              <div className="driver-code-row">
                <span className="driver-code">
                  {profile.code.slice(0, 3)}-
                  {showCode ? profile.code.slice(3) : '•••••••'}
                </span>
                <button
                  type="button"
                  className="code-eye"
                  onClick={() => setShowCode(!showCode)}
                >
                  {showCode ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <h2>{profile.name}</h2>
            </div>
            <div className="company-brand">
              {profile.logo_text && (
                <span className="company-logo">{profile.logo_text}</span>
              )}
              <span className="company-name">{profile.company_name}</span>
            </div>
            <button onClick={leave}>{t.logout}</button>
          </>
        )}
      </header>

      {!profile && (
        <div className="card">
          <h2>{t.driver}</h2>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={t.personalCode}
            autoComplete="off"
          />
          <button onClick={loadProfile}>{t.enter}</button>
          {error && <p className="error">{error}</p>}
        </div>
      )}

      {profile && (
        <div className="card">
          {profile.trips.length === 0 && <p>—</p>}
          {Object.keys(days).map((day) => (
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
              <div className="trip-cards">
                {days[day].map((trip) => (
                  <div className="trip-card" key={trip.id}>
                    <div className="trip-card-top">
                      <span className="trip-card-time">
                        {trip.planned_start
                          ? new Date(trip.planned_start).toLocaleTimeString(
                              t.locale,
                              {
                                hour: '2-digit',
                                minute: '2-digit',
                              },
                            )
                          : '—'}
                      </span>
                      <StatusBadge
                        status={trip.status}
                        label={t[trip.status]}
                      />
                    </div>
                    {!(trip.stops && trip.stops.length > 0) && (
                      <p className="trip-card-route">
                        {trip.origin} → {trip.destination}
                      </p>
                    )}

                    {(trip.vehicle_plate || trip.trailer_plate) && (
                      <p className="trip-card-plates">
                        {vehicleIcon(trip)}{' '}
                        {[trip.vehicle_plate, trip.trailer_plate]
                          .filter(Boolean)
                          .join(' + ')}
                      </p>
                    )}
                    <div className="trip-actions">
                      {trip.stops && trip.stops.length > 0 && (
                        <ol className="stop-list">
                          {trip.stops.map((stop, index) => (
                            <li
                              className={
                                'stop-item' +
                                (stop.arrived_at ? ' stop-done' : '')
                              }
                              key={stop.id}
                            >
                              <span className="stop-number">{index + 1}</span>
                              <div className="stop-info">
                                <strong>{stop.name}</strong>
                                <span>{stop.address}</span>
                              </div>
                              <div className="stop-buttons">
                                {trip.status === 'started' &&
                                  isLongRoute(trip, profile.depot_address) && (
                                    <a
                                      className="route-button"
                                      href={placeUrl(stop.address)}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      {t.openRoute}
                                    </a>
                                  )}
                                {stop.phone && (
                                  <a
                                    className="call-button"
                                    href={'tel:' + stop.phone}
                                  >
                                    <span className="call-label">{t.call}</span>
                                    <Phone size={16} />
                                  </a>
                                )}
                              </div>
                            </li>
                          ))}
                          {profile.depot_address && (
                            <li className="stop-item stop-return">
                              <Warehouse size={28} color="#ba7517" />
                              <div className="stop-info">
                                <strong>{t.returnToDepot}</strong>
                                <span>
                                  {[profile.depot_name, profile.depot_address]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </span>
                              </div>
                              <div className="stop-buttons">
                                {trip.status === 'started' &&
                                  isLongRoute(trip, profile.depot_address) && (
                                    <a
                                      className="route-button"
                                      href={placeUrl(profile.depot_address)}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      {t.openRoute}
                                    </a>
                                  )}
                                {profile.depot_phone && (
                                  <a
                                    className="call-button"
                                    href={'tel:' + profile.depot_phone}
                                  >
                                    <span className="call-label">{t.call}</span>
                                    <Phone size={16} />
                                  </a>
                                )}
                              </div>
                            </li>
                          )}
                        </ol>
                      )}
                      {trip.status === 'assigned' && (
                        <button onClick={() => startTrip(trip)}>
                          {t.start}
                        </button>
                      )}
                      {trip.status === 'started' && (
                        <>
                          <a
                            className="route-button"
                            href={tripRouteUrl(trip, profile.depot_address)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {t.openRoute}
                          </a>
                          {nextStop(trip) ? (
                            <button
                              onClick={() =>
                                sendAction(trip.code, 'stop-arrive')
                              }
                            >
                              {t.arrivedAt} {nextStop(trip).name}
                            </button>
                          ) : (
                            <button
                              onClick={() => sendAction(trip.code, 'arrive')}
                            >
                              {t.arrive}
                            </button>
                          )}
                        </>
                      )}
                      {trip.status === 'arrived' && (
                        <button onClick={() => sendAction(trip.code, 'finish')}>
                          {t.finish}
                        </button>
                      )}
                    </div>
                    {trip.status === 'started' && needsTruckNote(trip) && (
                      <p className="truck-note">{t.truckNote}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
          {error && <p className="error">{error}</p>}
        </div>
      )}

      {profile && (
        <FuelForm code={code} trip={pickFuelTrip(profile.trips)} t={t} />
      )}
    </div>
  )
}

export default DriverPage
