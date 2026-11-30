import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api'
})

const collectMessages = (value, key = '') => {
  if (typeof value === 'string') {
    return value.trim() ? (key ? `${key} : ${value.trim()}` : value.trim()) : ''
  }

  if (Array.isArray(value)) {
    return value.map((item) => collectMessages(item, key)).filter(Boolean).join(' • ')
  }

  if (value && typeof value === 'object') {
    if (typeof value.message === 'string') {
      return collectMessages(value.message, key)
    }
    if (typeof value.error === 'string') {
      return collectMessages(value.error, key)
    }
    return Object.entries(value)
      .filter(([entryKey]) => !['timestamp', 'status', 'path'].includes(entryKey))
      .map(([entryKey, entryValue]) => collectMessages(entryValue, entryKey || key))
      .filter(Boolean)
      .join(' • ')
  }

  return ''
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

    const message = error.response
      ? collectMessages(error.response.data) || fallback
      : fallback

    const customError = new Error(message)
    customError.status = status
    return Promise.reject(customError)
  }
)

export default api
