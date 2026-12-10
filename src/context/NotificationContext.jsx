import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useAuth } from './AuthContext'
import notificationService from '../services/notificationService'
import { createNotificationSocket } from '../services/notificationSocket'

const NotificationContext = createContext(null)

export const NotificationProvider = ({ children }) => {
  const { token, isAuthenticated } = useAuth()
  const [unreadCount, setUnreadCount] = useState(0)
  const [latestNotification, setLatestNotification] = useState(null)
  const [connectionStatus, setConnectionStatus] = useState('disconnected')
  const receivedNotificationIds = useRef(new Set())

  const refreshUnreadCount = useCallback(async () => {
    const requestToken = token
    if (!isAuthenticated || !requestToken) {
      setUnreadCount(0)
      return
    }

    try {
      const response = await notificationService.getUnreadCount()
      if (localStorage.getItem('token') === requestToken) {
        setUnreadCount(Number(response?.unreadCount) || 0)
      }
    } catch {
      return
    }
  }, [isAuthenticated, token])

  useEffect(() => {
    receivedNotificationIds.current.clear()
    setUnreadCount(0)
    setLatestNotification(null)

    refreshUnreadCount()
  }, [refreshUnreadCount, token])

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setConnectionStatus('disconnected')
      setLatestNotification(null)
      return
    }

    const socket = createNotificationSocket({
      token,
      onNotification: (notification) => {
        if (notification?.id && receivedNotificationIds.current.has(notification.id)) {
          return
        }
        if (notification?.id) {
          receivedNotificationIds.current.add(notification.id)
        }
        setLatestNotification(notification)
        if (!notification?.isRead) {
          setUnreadCount((current) => current + 1)
        }
      },
      onConnectionChange: setConnectionStatus
    })

    return () => {
      socket.disconnect()
      setConnectionStatus('disconnected')
    }
  }, [isAuthenticated, token])

  const markAsRead = useCallback(async (notification) => {
    const id = typeof notification === 'object' ? notification?.id : notification
    const updated = await notificationService.markAsRead(id)
    if (!notification?.isRead) {
      setUnreadCount((current) => Math.max(0, current - 1))
    }
    return updated
  }, [])

  const markAllAsRead = useCallback(async () => {
    const response = await notificationService.markAllAsRead()
    setUnreadCount(0)
    return response
  }, [])

  const deleteNotification = useCallback(async (id) => {
    await notificationService.deleteNotification(id)
    await refreshUnreadCount()
  }, [refreshUnreadCount])

  const value = {
    unreadCount,
    latestNotification,
    connectionStatus,
    refreshUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification
  }

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
}

export const useNotifications = () => {
  const context = useContext(NotificationContext)
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider')
  }
  return context
}

export default NotificationContext
