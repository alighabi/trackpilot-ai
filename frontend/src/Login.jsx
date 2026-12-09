import { useState } from 'react'
import { API_URL } from './api'

function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [showInfo, setShowInfo] = useState(false)

  async function login() {
    const response = await fetch(API_URL + '/api/login/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    })
    const data = await response.json()
    if (response.ok) {
      onLogin(data.token)
    } else if (response.status === 429) {
      setError('Too many attempts. Please wait a minute and try again.')
    } else {
      setError('Wrong username or password')
    }
  }
  return (
    <div className="card">
      <h2>
        Company login{' '}
        <button
          className="info-button"
          onClick={() => setShowInfo(!showInfo)}
          aria-label="About this app"
        >
          i
        </button>
      </h2>
      {showInfo && (
        <p className="intro">
          Track Pilot AI is a portfolio project: a trip management app for
          drivers and couriers. Companies log in here to create and follow
          trips. Drivers use the form below with a trip code.
          <br />
          Demo login: username <strong>demo</strong>, password{' '}
          <strong>demo123456789</strong>
        </p>
      )}
      <input
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        placeholder="Username"
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
      />
      <button onClick={login}>Log in</button>
      {error && <p className="error">{error}</p>}
    </div>
  )
}

export default Login
