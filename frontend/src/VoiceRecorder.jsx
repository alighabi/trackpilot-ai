import { useState, useRef, useEffect } from 'react'
import { Mic, Square, Trash2 } from 'lucide-react'

const MAX_SECONDS = 60

function pickMimeType() {
  const options = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4']
  if (!window.MediaRecorder) return ''
  return options.find((type) => MediaRecorder.isTypeSupported(type)) || ''
}

function VoiceRecorder({ onChange, t }) {
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [audioUrl, setAudioUrl] = useState('')
  const [error, setError] = useState('')
  const recorderRef = useRef(null)
  const chunksRef = useRef([])
  const timerRef = useRef(null)
  const streamRef = useRef(null)

  useEffect(() => {
    return () => {
      clearInterval(timerRef.current)
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop())
      }
    }
  }, [])

  function stop() {
    clearInterval(timerRef.current)
    setRecording(false)
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop()
    }
  }

  async function start() {
    setError('')
    if (!window.MediaRecorder || !navigator.mediaDevices) {
      setError('micUnavailable')
      return
    }
    let stream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      setError('micDenied')
      return
    }
    streamRef.current = stream
    const mimeType = pickMimeType()
    const recorder = new MediaRecorder(
      stream,
      mimeType ? { mimeType } : undefined,
    )
    chunksRef.current = []
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunksRef.current.push(event.data)
    }
    recorder.onstop = () => {
      stream.getTracks().forEach((track) => track.stop())
      const type = recorder.mimeType || mimeType || 'audio/webm'
      const blob = new Blob(chunksRef.current, { type })
      setAudioUrl(URL.createObjectURL(blob))
      onChange(blob)
    }
    recorder.start()
    recorderRef.current = recorder
    setRecording(true)
    setSeconds(0)
    let elapsed = 0
    timerRef.current = setInterval(() => {
      elapsed += 1
      setSeconds(elapsed)
      if (elapsed >= MAX_SECONDS) stop()
    }, 1000)
  }

  function discard() {
    URL.revokeObjectURL(audioUrl)
    setAudioUrl('')
    onChange(null)
  }

  const minutes = Math.floor(seconds / 60)
  const rest = String(seconds % 60).padStart(2, '0')

  return (
    <div className="voice-recorder">
      {!recording && !audioUrl && (
        <button
          type="button"
          className="voice-button"
          onClick={start}
          aria-label={t.recordVoice}
          title={t.recordVoice}
        >
          <Mic size={28} />
        </button>
      )}
      {recording && (
        <div className="voice-recording">
          <button
            type="button"
            className="voice-button voice-stop"
            onClick={stop}
            aria-label={t.stopRecording}
            title={t.stopRecording}
          >
            <Square size={24} />
          </button>
          <span className="voice-timer">
            {minutes}:{rest}
          </span>
        </div>
      )}
      {audioUrl && (
        <div className="voice-preview">
          <audio controls src={audioUrl} />
          <button
            type="button"
            className="voice-button voice-discard"
            onClick={discard}
            aria-label={t.discardVoice}
            title={t.discardVoice}
          >
            <Trash2 size={22} />
          </button>
        </div>
      )}
      {error && <p className="error">{t[error]}</p>}
    </div>
  )
}

export default VoiceRecorder
