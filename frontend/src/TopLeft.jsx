import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

function TopLeft({ t }) {
  return (
    <div className="top-left">
      <Link to="/" className="back-button" aria-label={t.back}>
        <ArrowLeft size={20} />
      </Link>
      <Link to="/" className="logo-box">
        Track Pilot AI
      </Link>
    </div>
  )
}

export default TopLeft
