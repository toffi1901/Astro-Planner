const BASE = 'http://localhost:8080/api'
let accessToken = null
let refreshing = null
let sessionExpiredHandler = null

export const setAccessToken = (t) => { accessToken = t}
export const setSessionExpiredHandler = (fn) => { sessionExpiredHandler = fn }

const ERROR_MESSAGES = {
  'invalid credentials': 'Неверная почта или пароль',
  'too many attempts': 'Слишком много попыток входа. Попробуйте позже',
  'account is blocked': 'Аккаунт заблокирован',
  'email and password are required': 'Заполните почту и пароль',
  'Login and password must be filled!': 'Заполните почту и пароль',
  'Incorrect email': 'Некорректная почта',
  'password must be at least 8 characters': 'Пароль должен быть не короче 8 символов',
  'registration failed': 'Не удалось зарегистрироваться',
  'user is blocked: no input': 'Аккаунт заблокирован',
  'file too large': 'Файл слишком большой: не больше 5 МБ',
  'missing file': 'Выберите файл',
}

function requestError(message, status) {
  const err = new Error(ERROR_MESSAGES[message] ?? message)
  err.status = status
  return err
}

async function readResponse(r) {
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw requestError(data.error || 'Ошибка запроса', r.status)
  return data
}

export async function query(path, options = {}) {
  const headers = { ...options.headers }
  // заголовок JSON нужен только текстовым запросам; для файла (FormData) браузер ставит свой
  if (typeof options.body === 'string') headers['Content-Type'] = 'application/json'
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  try {
    return await fetch(BASE + path, { ...options, headers, credentials: 'include'})
  } catch {
    throw requestError('Не удалось связаться с сервером')
  }
}

export function refresh() {
  if (!refreshing) { // не отправляем второй запрос!!!
    refreshing = query('/auth/refresh', { method: 'POST' }).then(async (r) => {
      if (!r.ok) {
        setAccessToken(null)
        return false
      }
      setAccessToken((await r.json()).access_token)
      return true
    }).finally(() => { refreshing = null })
  }
  return refreshing
}

export async function login(email, password) {
  const r = await query('/auth/login', {
    method: 'POST',
    body: JSON.stringify({email, password})
  })
  const data = await readResponse(r)
  setAccessToken(data.access_token)
  return data
}

export async function reg(email, password) {
  const r = await query('/auth/register', {
    method: 'POST',
    body: JSON.stringify({email, password})
  })
  return readResponse(r)
}

export async function apiFetch(path, options) {
  let r = await query(path, options)
  if (r.status == 401) {
    if (await refresh()) {
      // токен устарел: обновляем его и повторяем запрос
      r = await query(path, options)
    } else {
      // обновить не вышло: сессии больше нет
      sessionExpiredHandler?.()
    }
  }
  return r
}

async function request(path, options) {
  return readResponse(await apiFetch(path, options))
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

// файл отправляется не как JSON: браузер сам ставит нужный заголовок для FormData
export const uploadAvatar = (file) => {
  const form = new FormData()
  form.append('file', file)
  return request('/profile/avatar', { method: 'POST', body: form })
}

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

// список пользователей для администратора: целиком или по части почты
export const getUsers = (search = '') =>
  request(`/admin/users?${new URLSearchParams({ search })}`)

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

export const getBible = () => request('/celestial-objects', { method: 'GET'})