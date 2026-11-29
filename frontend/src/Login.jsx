import { useState } from 'react'
import { API_URL } from './api'

function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function login() {
    const response = await fetch(API_URL + '/api/login/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    })
    const data = await response.json()
    if (response.ok) {
      onLogin(data.token)
    } else {
      setError('Wrong username or password')
    }
  }

  return (
    <div className="card">
      <h2>Company login</h2>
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
      {error && <p>{error}</p>}
    </div>
  )
}

export default Login
