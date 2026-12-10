import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api',
  timeout: 45000
})

const FORBIDDEN_ERROR_FIELDS = new Set([
  'timestamp',
  'status',
  'path',
  'trace',
  'exception',
  'stack'
])

const collectDetails = (value, key = '') => {
  if (typeof value === 'string' || typeof value === 'number') {
    const text = String(value).trim()
    if (!text) return ''
    return key ? `${key} : ${text}` : text
  }

  if (Array.isArray(value)) {
    return value.map((item) => collectDetails(item, key)).filter(Boolean).join(' • ')
  }

  if (value && typeof value === 'object') {
    return Object.entries(value)
      .filter(([entryKey]) => !FORBIDDEN_ERROR_FIELDS.has(entryKey))
      .map(([entryKey, entryValue]) => collectDetails(entryValue, entryKey))
      .filter(Boolean)
      .join(' • ')
  }

  return ''
}

const extractSafeMessage = (data) => {
  if (!data || typeof data !== 'object') return ''

  const primary = [data.message, data.error]
    .filter((value) => typeof value === 'string' && value.trim())
    .map((value) => value.trim())
    .join(' • ')

  const details = data.details ? collectDetails(data.details) : ''
  return [primary, details].filter(Boolean).join(' • ')
}

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

api.interceptors.response.use(
  (response) => {
    return response.data
  },
  (error) => {
    const status = error.response?.status
    const isLoginRequest = error.config?.url?.includes('/auth/login')

    if (status === 401 && !isLoginRequest) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    }

    let fallback = 'Une erreur inattendue est survenue'

    if (!error.response) {
      fallback = 'Impossible de communiquer avec le serveur. Vérifiez que le backend est actif.'
    } else if (status === 401) {
      fallback = 'Email ou mot de passe incorrect'
    } else if (status === 403) {
      fallback = 'Vous n’avez pas les droits nécessaires pour accéder à cette ressource'
    }

    const message = error.response && status < 500 && status !== 403
      ? extractSafeMessage(error.response.data) || fallback
      : fallback

    const customError = new Error(message)
    customError.status = status
    return Promise.reject(customError)
  }
)

export default api
