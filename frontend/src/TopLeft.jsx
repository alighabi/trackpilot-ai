import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

function TopLeft({ t }) {
  return (
    <div className="top-left">
      <Link to="/" className="back-button" aria-label={t.back}>
        <ArrowLeft size={20} />
      </Link>
      <Link to="/" className="logo-box">
        <span className="logo-title">Track Pilot</span>
        <small className="logo-tagline">{t.tagline}</small>
      </Link>
    </div>
  )
}

export default TopLeft
