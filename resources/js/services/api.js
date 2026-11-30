import axios from 'axios'

const configuredBase = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

export const apiOrigin = configuredBase.endsWith('/api') ? configuredBase.slice(0, -4) : configuredBase

export const apiBase = !configuredBase
  ? '/api'
  : configuredBase.endsWith('/api')
    ? configuredBase
    : configuredBase + '/api'

// LaundryApp uses session/cookie authentication.
// Do not attach Authorization: Bearer tokens from localStorage.
const pendingGetRequests = new Map()
const cachedGetResponses = new Map()
const GET_CACHE_TTL = 2 * 60 * 1000
const PERSISTENT_GET_CACHE_PREFIX = 'sunriseLaundry:get-cache:'

const readPersistentCache = (key) => {
  try {
    const raw = localStorage.getItem(`${PERSISTENT_GET_CACHE_PREFIX}${key}`)
    if (!raw) return null

    const cached = JSON.parse(raw)
    if (!cached || cached.expiresAt <= Date.now() || !Object.hasOwn(cached, 'data')) {
      localStorage.removeItem(`${PERSISTENT_GET_CACHE_PREFIX}${key}`)
      return null
    }

    return cached
  } catch {
    return null
  }
}

const writePersistentCache = (key, data, expiresAt) => {
  try {
    localStorage.setItem(
      `${PERSISTENT_GET_CACHE_PREFIX}${key}`,
      JSON.stringify({ data, expiresAt }),
    )
  } catch {
    // Storage may be unavailable or full; the in-memory cache still works.
  }
}

export const clearGetCache = () => {
  cachedGetResponses.clear()

  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PERSISTENT_GET_CACHE_PREFIX))
      .forEach((key) => localStorage.removeItem(key))
  } catch {
    // Ignore storage access errors.
  }
}

export const getCached = async (url, config = {}, ttl = GET_CACHE_TTL) => {
  const key = `${url}:${JSON.stringify(config.params || {})}`
  const cached = cachedGetResponses.get(key)
  if (cached && cached.expiresAt > Date.now()) return cached.response
  if (cached) cachedGetResponses.delete(key)

  const persistent = readPersistentCache(key)
  if (persistent) {
    const response = {
      data: persistent.data,
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    }
    cachedGetResponses.set(key, { response, expiresAt: persistent.expiresAt })
    return response
  }

  const response = await getDeduped(url, config)
  const expiresAt = Date.now() + ttl
  cachedGetResponses.set(key, { response, expiresAt })
  writePersistentCache(key, response.data, expiresAt)
  return response
}

export const getDeduped = (url, config = {}) => {
  const key = `${url}:${JSON.stringify(config.params || {})}`
  if (pendingGetRequests.has(key)) return pendingGetRequests.get(key)

  const request = apiClient.get(url, config).finally(() => {
    if (pendingGetRequests.get(key) === request) pendingGetRequests.delete(key)
  })
  pendingGetRequests.set(key, request)
  return request
}

const apiClient = axios.create({
  baseURL: apiBase,
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
})

// If the session is no longer valid, clear cached user/menu data and redirect.
// A 403 is a permission issue, not a logout.
apiClient.interceptors.response.use(
  (response) => {
    const method = String(response.config?.method || 'get').toLowerCase()
    if (method !== 'get') clearGetCache()
    return response
  },
  (error) => {
    const status = error.response?.status
    const requestUrl = String(error.config?.url || '').toLowerCase()
    const isLoginRequest = requestUrl.includes('/auth/login') || requestUrl.includes('/login')

    if (status === 401 && !isLoginRequest) {
      clearGetCache()
      localStorage.removeItem('auth_token')
      localStorage.removeItem('access_token')
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      localStorage.removeItem('currentUser')
      localStorage.removeItem('permissions')
      localStorage.removeItem('menus')
      sessionStorage.removeItem('sunriseLaundryMenus')

      if (window.location.pathname !== '/login') {
        window.location.replace('/login')
      }
    }

    return Promise.reject(error)
  },
)

export default apiClient
