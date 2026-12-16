const BASE = 'http://localhost:8080/api'
let accessToken = null

export const setAccessToken = (t) => { accessToken = t}

async function query(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers }
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  return fetch(BASE + path, { ...options, headers, credentials: 'include'})
}

export async function refresh() {
  const r = await query('/auth/refresh', { method: 'POST' })
  if (!r.ok) {
    setAccessToken(null)
    return false
  }
  setAccessToken((await r.json()).access_token)
  return true
}

export async function login(email, password) {
  const r = await query('/auth/login', {
    method: 'POST',
    body: JSON.stringify({email, password})
  })
  const data = await r.json()
  if (!r.ok) throw new Error(data.error)
  setAccessToken(data.access_token)
  return data
}

export async function reg(email, password) {
  const r = await query('/auth/register', {
    method: 'POST',
    body: JSON.stringify({email, password})
  })
  const data = await r.json()
  if (!r.ok) throw new Error(data.error)
  return data
}

export async function apiFetch(path, options) {
  let r = await query(path, options)
  if (r.status == 401 && await refresh()) r = await query(path, options)
  return r
}

async function request(path, options) {
  const r = await apiFetch(path, options)
  const data = await r.json().catch(() => ({}))
  if (!r.ok) {
    const err = new Error(data.error || 'Ошибка запроса')
    err.status = r.status
    throw err
  }
  return data
}

export const getProfile = () => request('/profile')

export const updateLocation = (latitude, longitude) =>
  request('/profile', {
    method: 'PUT',
    body: JSON.stringify({ latitude, longitude }),
})

export const changePassword = (old_password, new_password) =>
  request('/profile/password', {
    method: 'PUT',
    body: JSON.stringify({ old_password, new_password }),
})

export const getSatellites = () => request('/satellites')

export const filterSatellites = (filter = '', value = '') => {
  const params = new URLSearchParams()
  if (filter) params.set('filter', filter)
  if (value) params.set('value', value)
  return request(`/satellites/filter?${params}`)
}

export const predictSatellite = (noradId, start, end) =>
  request(`/satellites/${noradId}/predict`, {
    method: 'POST',
    body: JSON.stringify({
      start_time: new Date(start).toISOString(),
      end_time: new Date(end).toISOString(),
    }),
  })

export async function logout() {
  try {
    await apiFetch('/auth/logout', { method: 'POST' })
  } finally {
    setAccessToken(null)
  }
}

export const getSessions = () => request('/profile/sessions')

export const removeSession = (jti) =>
  request(`/profile/sessions/${encodeURIComponent(jti)}`, { method: 'DELETE' })

export const changeUserRole = (id, role) =>
  request(`/admin/users/${id}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  })

export const setUserBlocked = (id, is_blocked) =>
  request(`/admin/users/${id}/block`, {
    method: 'PATCH',
    body: JSON.stringify({ is_blocked }),
  })

export const removeUserSessions = (id) =>
  request(`/admin/users/${id}/sessions`, { method: 'DELETE' })

export function getCurrentJti() {
  if (!accessToken) return null
  try {
    const payload = accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(payload)).jti ?? null
  } catch {
    return null
  }
}

export const getBible = () => request('/celestial-objects', {
    method: 'GET'})