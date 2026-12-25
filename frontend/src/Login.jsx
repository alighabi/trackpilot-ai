import { useState } from 'react'
import { API_URL } from './api'
import { Eye, EyeOff } from 'lucide-react'

function Login({ onLogin, t }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [showInfo, setShowInfo] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  async function login() {
    const response = await fetch(API_URL + '/api/login/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    })
    const data = await response.json()
    if (response.ok) {
      onLogin(data.access, data.refresh)
    } else if (response.status === 429) {
      setError('loginTooMany')
    } else {
      setError('loginWrong')
    }
  }
  return (
    <div className="card">
      <h2>
        {t.companyLogin}{' '}
        <button
          className="info-button"
          onClick={() => setShowInfo(!showInfo)}
          aria-label={t.aboutApp}
        >
          i
        </button>
      </h2>
      {showInfo && (
        <p className="intro">
          {t.intro}
          <br />
          {t.demoLogin}: {t.username} <strong>demo</strong>, {t.password}{' '}
          <strong>demo123456789</strong>
        </p>
      )}
      <input
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        placeholder={t.username}
      />
      <div className="password-field">
        <input
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={t.password}
        />
        <button
          type="button"
          className="eye-button"
          onClick={() => setShowPassword(!showPassword)}
          aria-label={showPassword ? t.hidePassword : t.showPassword}
        >
          {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </div>
      <button onClick={login}>{t.login}</button>
      {error && <p className="error">{t[error]}</p>}
    </div>
  )
}

export default Login
