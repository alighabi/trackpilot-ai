import { Link } from 'react-router-dom'
import { User, Building2 } from 'lucide-react'

function Home({ t }) {
  return (
    <div className="home">
      <div className="home-logo">
        <span className="logo-box">
          <span className="logo-title">Track Pilot</span>
          <small className="logo-tagline">{t.tagline}</small>
        </span>
      </div>
      <div className="home-choices">
        <Link to="/driver" className="home-card">
          <User size={44} />
          <span>{t.homeDriver}</span>
        </Link>
        <Link to="/company" className="home-card">
          <Building2 size={44} />
          <span>{t.homeCompany}</span>
        </Link>
      </div>
    </div>
  )
}

export default Home
