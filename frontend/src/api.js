export const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

async function refreshAccessToken() {
  const refresh = localStorage.getItem('refresh')
  if (!refresh) return false
  const response = await fetch(API_URL + '/api/refresh/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh }),
  })
  if (!response.ok) return false
  const data = await response.json()
  localStorage.setItem('access', data.access)
  if (data.refresh) localStorage.setItem('refresh', data.refresh)
  return true
}

export async function authFetch(url, options = {}) {
  function send() {
    return fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        Authorization: 'Bearer ' + localStorage.getItem('access'),
      },
    })
  }
  let response = await send()
  if (response.status === 401 && (await refreshAccessToken())) {
    response = await send()
  }
  return response
}
