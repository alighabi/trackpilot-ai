import { useState } from 'react'
import { Play } from 'lucide-react'

function VoicePlayer({ load, t }) {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)

  async function play() {
    setLoading(true)
    setFailed(false)
    try {
      const blob = await load()
      setUrl(URL.createObjectURL(blob))
    } catch {
      setFailed(true)
    }
    setLoading(false)
  }

  if (url) {
    return <audio className="voice-audio" controls autoPlay src={url} />
  }

  return (
    <div className="voice-player">
      <button
        type="button"
        className="voice-play"
        onClick={play}
        disabled={loading}
        aria-label={t.listen}
        title={t.listen}
      >
        <Play size={22} />
        <span>{t.listen}</span>
      </button>
      {failed && <p className="error">{t.audioFailed}</p>}
    </div>
  )
}

export default VoicePlayer
