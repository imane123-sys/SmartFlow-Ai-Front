import { Client } from '@stomp/stompjs'

const DEFAULT_API_URL = 'http://localhost:8080/api'

const getApiBaseUrl = () => import.meta.env.VITE_API_URL || DEFAULT_API_URL

const normalizeBaseUrl = (url) => {
  const trimmed = (url || DEFAULT_API_URL).replace(/\/+$/, '')
  return trimmed.endsWith('/api') ? trimmed.slice(0, -4) : trimmed
}

export const resolveWebSocketUrl = () => {
  const configuredUrl = import.meta.env.VITE_WS_URL
  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, '')
  }

  const baseUrl = normalizeBaseUrl(getApiBaseUrl())
  if (baseUrl.startsWith('/')) {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    return `${protocol}//${window.location.host}${baseUrl}/ws`
  }

  return `${baseUrl.replace(/^http/, 'ws')}/ws`
}

export const createNotificationSocket = ({ token, onNotification, onConnectionChange }) => {
  let subscription = null
  let active = true

  const updateStatus = (status) => {
    if (active && onConnectionChange) {
      onConnectionChange(status)
    }
  }

  const client = new Client({
    webSocketFactory: () => new WebSocket(resolveWebSocketUrl(), ['v12.stomp', 'v11.stomp', 'v10.stomp']),
    connectHeaders: {
      Authorization: `Bearer ${token}`
    },
    reconnectDelay: 5000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    onConnect: () => {
      if (subscription) {
        subscription.unsubscribe()
      }

      subscription = client.subscribe('/user/queue/notifications', (message) => {
        try {
          const notification = JSON.parse(message.body)
          if (active && notification && onNotification) {
            onNotification(notification)
          }
        } catch {
          return
        }
      })

      updateStatus('connected')
    },
    onDisconnect: () => updateStatus('disconnected'),
    onWebSocketClose: () => updateStatus('disconnected'),
    onWebSocketError: () => updateStatus('error'),
    onStompError: () => updateStatus('error')
  })

  client.activate()

  return {
    disconnect: () => {
      active = false
      const currentSubscription = subscription
      subscription = null
      try {
        if (currentSubscription && client.connected) {
          currentSubscription.unsubscribe()
        }
      } catch {
        // ignore: socket already closing/closed
      }
      try {
        client.deactivate().catch(() => {})
      } catch {
        // ignore: client already deactivated
      }
    }
  }
}
