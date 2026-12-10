import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  FileText,
  RefreshCw,
  UserCheck,
  Wrench,
  X,
  XCircle
} from 'lucide-react'
import { useNotifications } from '../../context/NotificationContext'
import {
  getNotificationTargetPath,
  getNotificationTypeConfig
} from '../../utils/notificationFormatters'

const MAX_VISIBLE_TOASTS = 3
const AUTO_DISMISS_MS = 6000

const iconMap = {
  alert: AlertTriangle,
  user: UserCheck,
  refresh: RefreshCw,
  charter: FileText,
  success: CheckCircle2,
  danger: XCircle,
  intervention: Wrench,
  bell: Bell
}

const NotificationToastCard = ({ notification, onClose, onOpen }) => {
  const config = getNotificationTypeConfig(notification.type)
  const Icon = iconMap[config.icon] || Bell
  const targetPath = getNotificationTargetPath(notification)

  return (
    <div
      className={`notification-toast notification-toast-${config.variant}`}
      role="alert"
      onClick={() => onOpen(notification, targetPath)}
    >
      <div className={`notification-toast-icon notification-icon-${config.variant}`}>
        <Icon size={18} />
      </div>

      <div className="notification-toast-body">
        <span className="notification-toast-label">{config.label}</span>
        <h4 className="notification-toast-title">{notification.title}</h4>
        <p className="notification-toast-message">{notification.message}</p>
        {targetPath && (
          <span className="notification-toast-link">
            Ouvrir <ArrowRight size={12} />
          </span>
        )}
      </div>

      <button
        type="button"
        className="notification-toast-close"
        onClick={(event) => {
          event.stopPropagation()
          onClose(notification.id)
        }}
        aria-label="Fermer la notification"
        title="Fermer"
      >
        <X size={15} />
      </button>
    </div>
  )
}

export const NotificationToast = () => {
  const { latestNotification } = useNotifications()
  const navigate = useNavigate()
  const [toasts, setToasts] = useState([])
  const timersRef = useRef(new Map())

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
    const timer = timersRef.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timersRef.current.delete(id)
    }
  }, [])

  useEffect(() => {
    if (!latestNotification?.id) return

    const id = latestNotification.id
    setToasts((current) => {
      if (current.some((toast) => toast.id === id)) return current
      const next = [...current, latestNotification]
      return next.slice(-MAX_VISIBLE_TOASTS)
    })

    if (!timersRef.current.has(id)) {
      const timer = setTimeout(() => dismiss(id), AUTO_DISMISS_MS)
      timersRef.current.set(id, timer)
    }
  }, [latestNotification, dismiss])

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      timers.forEach((timer) => clearTimeout(timer))
      timers.clear()
    }
  }, [])

  const handleOpen = (notification, targetPath) => {
    dismiss(notification.id)
    if (targetPath) {
      navigate(targetPath)
    }
  }

  if (toasts.length === 0) return null

  return (
    <div className="notification-toast-stack" aria-live="polite">
      {toasts.map((notification) => (
        <NotificationToastCard
          key={notification.id}
          notification={notification}
          onClose={dismiss}
          onOpen={handleOpen}
        />
      ))}
    </div>
  )
}

export default NotificationToast
