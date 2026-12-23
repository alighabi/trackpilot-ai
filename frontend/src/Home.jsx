import { Link } from 'react-router-dom'

function Home({ t }) {
  return (
    <div className="home">
      <h1>Track Pilot AI</h1>
      <div className="home-choices">
        <Link to="/driver" className="home-card">
          {t.homeDriver}
        </Link>
        <Link to="/company" className="home-card">
          {t.homeCompany}
        </Link>
      </div>
    </div>
  )
}

export default Home
