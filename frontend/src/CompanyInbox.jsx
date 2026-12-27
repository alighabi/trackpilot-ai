import { useState, useEffect, useRef } from 'react'
import { Mail, Mic } from 'lucide-react'
import { API_URL, authFetch } from './api'
import VoiceRecorder from './VoiceRecorder'
import VoicePlayer from './VoicePlayer'

function messageLabel(text, t) {
  const quick = {
    'quick:ok': '👍 ' + t.quickOk,
    'quick:late': '⏱️ ' + t.quickLate,
    'quick:problem': '⚠️ ' + t.quickProblem,
  }
  return quick[text] || text
}

function playSiren(ctx) {
  const now = ctx.currentTime
  const tones = [880, 660, 880, 660]
  tones.forEach((freq, i) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.value = freq
    gain.gain.value = 0.35
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now + i * 0.25)
    osc.stop(now + i * 0.25 + 0.22)
  })
}

function CompanyInbox({ drivers, onChanged, t }) {
  const [showList, setShowList] = useState(false)
  const [messageDriver, setMessageDriver] = useState(null)
  const [messageText, setMessageText] = useState('')
  const [voiceBlob, setVoiceBlob] = useState(null)
  const [recorderKey, setRecorderKey] = useState(0)
  const [conversation, setConversation] = useState([])
  const [messageError, setMessageError] = useState('')
  const [alarm, setAlarm] = useState(false)
  const threadRef = useRef(null)
  const audioRef = useRef(null)
  const lastUnread = useRef(0)

  const totalUnread = drivers.reduce((sum, d) => sum + d.unread_replies, 0)

  useEffect(() => {
    function unlock() {
      if (!audioRef.current) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext
        audioRef.current = new AudioCtx()
      }
      if (audioRef.current.state === 'suspended') {
        audioRef.current.resume()
      }
    }
    window.addEventListener('click', unlock)
    return () => window.removeEventListener('click', unlock)
  }, [])

  useEffect(() => {
    if (totalUnread > lastUnread.current) setAlarm(true)
    if (totalUnread === 0) setAlarm(false)
    lastUnread.current = totalUnread
  }, [totalUnread])

  useEffect(() => {
    if (!alarm) return
    function ring() {
      if (audioRef.current) playSiren(audioRef.current)
    }
    ring()
    const id = setInterval(ring, 1500)
    return () => clearInterval(id)
  }, [alarm])

  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight
    }
  }, [conversation])

  async function loadConversation(driver) {
    const response = await authFetch(
      API_URL + '/api/drivers/' + driver.id + '/conversation/',
    )
    if (response.ok) {
      const data = await response.json()
      setConversation(data.reverse())
    }
  }

  async function openChat(driver) {
    setShowList(false)
    setMessageDriver(driver)
    setMessageText('')
    setVoiceBlob(null)
    setMessageError('')
    setConversation([])
    await loadConversation(driver)
    if (driver.unread_replies > 0) {
      await authFetch(
        API_URL + '/api/drivers/' + driver.id + '/replies-read/',
        { method: 'POST' },
      )
      onChanged()
    }
  }

  async function loadAudio(messageId) {
    const response = await authFetch(
      API_URL + '/api/messages/' + messageId + '/audio/',
    )
    if (!response.ok) throw new Error('audio')
    return response.blob()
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
      setMessageText('')
      setVoiceBlob(null)
      setRecorderKey(recorderKey + 1)
      setMessageError('')
      await loadConversation(messageDriver)
    } else {
      setMessageError('createFailed')
    }
  }

  return (
    <>
      <div className="bell-box">
        <button
          type="button"
          className="inbox-button"
          onClick={() => {
            setAlarm(false)
            setShowList(!showList)
          }}
          aria-label={t.messages}
          title={t.messages}
        >
          <Mail size={22} className={totalUnread > 0 ? 'bell-ring' : ''} />
          {totalUnread > 0 && <span className="bell-badge">{totalUnread}</span>}
        </button>
      </div>
      {showList && (
        <div className="messages-panel">
          <h3>{t.messages}</h3>
          {drivers.length === 0 && <p>—</p>}
          {drivers.map((d) => (
            <button
              type="button"
              key={d.id}
              className="inbox-driver"
              onClick={() => openChat(d)}
            >
              <span>
                {d.first_name} {d.last_name}
              </span>
              {d.unread_replies > 0 && (
                <span className="inbox-count">{d.unread_replies}</span>
              )}
            </button>
          ))}
        </div>
      )}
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
            <div className="thread" ref={threadRef}>
              {conversation.length === 0 && <p>{t.noMessages}</p>}
              {conversation.map((m) => (
                <div
                  key={m.id}
                  className={
                    'message-item ' +
                    (m.sender === 'company' ? 'mine' : 'theirs') +
                    (!m.read && m.sender === 'driver' ? ' new' : '')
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
            <textarea
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder={t.writeMessage}
              maxLength={300}
              rows={3}
            />
            <VoiceRecorder key={recorderKey} onChange={setVoiceBlob} t={t} />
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
    </>
  )
}

export default CompanyInbox
