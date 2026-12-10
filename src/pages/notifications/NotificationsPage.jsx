import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  PlayCircle,
  RefreshCw,
  RotateCw,
  Trash2,
  UserCheck,
  Wrench,
  XCircle
} from 'lucide-react'
import notificationService from '../../services/notificationService'
import { useNotifications } from '../../context/NotificationContext'
import Loading from '../../components/common/Loading'
import EmptyState from '../../components/common/EmptyState'
import { formatDateTime } from '../../utils/formatters'
import {
  getNotificationTargetPath,
  getNotificationTypeConfig
} from '../../utils/notificationFormatters'

const PAGE_SIZE = 10

const notificationIcons = {
  alert: AlertTriangle,
  user: UserCheck,
  refresh: RefreshCw,
  charter: FileText,
  success: CheckCircle2,
  danger: XCircle,
  intervention: Wrench,
  bell: Bell
}

const getConnectionLabel = (status) => {
  if (status === 'connected') return 'Temps réel actif'
  if (status === 'error') return 'Connexion temps réel indisponible'
  return 'Connexion temps réel en cours'
}

const NotificationItem = ({ notification, pending, onMarkAsRead, onDelete }) => {
  const config = getNotificationTypeConfig(notification.type)
  const Icon = notificationIcons[config.icon] || Bell
  const targetPath = getNotificationTargetPath(notification)
  const unread = !notification.isRead

  return (
    <article className={`notification-item${unread ? ' notification-item-unread' : ''}`}>
      <div className={`notification-icon notification-icon-${config.variant}`}>
        <Icon size={18} />
      </div>

      <div className="notification-content">
        <div className="notification-title-row">
          <h3 className="notification-title">{notification.title}</h3>
          <span className={`status-badge status-badge-${config.variant}`}>{config.label}</span>
        </div>

        <p className="notification-message">{notification.message}</p>

        <div className="notification-meta">
          <span className="notification-meta-item">
            <Clock size={13} />
            {formatDateTime(notification.createdAt)}
          </span>
          {notification.incidentReference && (
            <span className="notification-context">Incident {notification.incidentReference}</span>
          )}
          {notification.interventionReference && (
            <span className="notification-context">Intervention {notification.interventionReference}</span>
          )}
          {notification.charterId && (
            <span className="notification-context">Charte #{notification.charterId}</span>
          )}
        </div>
      </div>

      <div className="notification-actions">
        {targetPath && (
          <Link to={targetPath} className="btn btn-outline btn-sm">
            Ouvrir <ArrowRight size={12} />
          </Link>
        )}
        {unread && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onMarkAsRead(notification)}
            disabled={pending}
          >
            <CheckCircle2 size={14} />
            Marquer lue
          </button>
        )}
        <button
          type="button"
          className="notification-delete-btn"
          onClick={() => onDelete(notification)}
          disabled={pending}
          title="Supprimer la notification"
          aria-label="Supprimer la notification"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </article>
  )
}

export const NotificationsPage = () => {
  const {
    unreadCount,
    latestNotification,
    connectionStatus,
    markAsRead,
    markAllAsRead,
    deleteNotification
  } = useNotifications()

  const [notifications, setNotifications] = useState([])
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [pendingId, setPendingId] = useState(null)
  const [markingAll, setMarkingAll] = useState(false)
  const handledRealtimeIdRef = useRef(null)

  const fetchNotifications = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const params = {
        page,
        size: PAGE_SIZE,
        sort: 'createdAt,desc'
      }

      if (unreadOnly) {
        params.unreadOnly = true
      }

      const response = await notificationService.getUserNotifications(params)
      setNotifications(response?.content || [])
      setTotalPages(response?.totalPages || 0)
      setTotalElements(response?.totalElements || 0)
    } catch (fetchError) {
      setError(fetchError.message || 'Impossible de récupérer les notifications')
      setNotifications([])
      setTotalPages(0)
      setTotalElements(0)
    } finally {
      setLoading(false)
    }
  }, [page, unreadOnly])

  useEffect(() => {
    fetchNotifications()
  }, [fetchNotifications])

  useEffect(() => {
    if (!latestNotification || handledRealtimeIdRef.current === latestNotification.id) {
      return
    }

    handledRealtimeIdRef.current = latestNotification.id
    if (page === 0 && (!unreadOnly || !latestNotification.isRead)) {
      fetchNotifications()
    }
  }, [latestNotification, page, unreadOnly, fetchNotifications])

  const handleMarkAsRead = async (notification) => {
    if (notification.isRead) return

    setPendingId(notification.id)
    setActionError(null)

    try {
      await markAsRead(notification)
      await fetchNotifications()
    } catch (actionFailure) {
      setActionError(actionFailure.message || 'Impossible de marquer la notification comme lue')
    } finally {
      setPendingId(null)
    }
  }

  const handleMarkAllAsRead = async () => {
    setMarkingAll(true)
    setActionError(null)

    try {
      await markAllAsRead()
      await fetchNotifications()
    } catch (actionFailure) {
      setActionError(actionFailure.message || 'Impossible de marquer les notifications comme lues')
    } finally {
      setMarkingAll(false)
    }
  }

  const handleDelete = async (notification) => {
    if (!window.confirm('Supprimer définitivement cette notification ?')) {
      return
    }

    setPendingId(notification.id)
    setActionError(null)

    try {
      await deleteNotification(notification.id)
      await fetchNotifications()
    } catch (actionFailure) {
      setActionError(actionFailure.message || 'Impossible de supprimer la notification')
    } finally {
      setPendingId(null)
    }
  }

  const changeFilter = (nextUnreadOnly) => {
    setUnreadOnly(nextUnreadOnly)
    setPage(0)
  }

  return (
    <div>
      <div className="page-header notifications-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">
            Suivi en temps réel des incidents, chartes et interventions
          </p>
        </div>

        <div className="notifications-header-actions">
          <span className={`notification-live-status notification-live-status-${connectionStatus}`}>
            <span className="notification-live-dot" />
            {getConnectionLabel(connectionStatus)}
          </span>

          <button
            type="button"
            className="btn btn-outline btn-md"
            onClick={fetchNotifications}
            disabled={loading}
          >
            <RotateCw size={15} />
            Actualiser
          </button>

          <button
            type="button"
            className="btn btn-primary btn-md"
            onClick={handleMarkAllAsRead}
            disabled={markingAll || unreadCount === 0}
          >
            <CheckCheck size={15} />
            Tout marquer comme lu
          </button>
        </div>
      </div>

      <div className="notification-toolbar">
        <div className="notification-filters">
          <button
            type="button"
            className={`notification-filter${!unreadOnly ? ' active' : ''}`}
            onClick={() => changeFilter(false)}
            aria-pressed={!unreadOnly}
          >
            Toutes
          </button>
          <button
            type="button"
            className={`notification-filter${unreadOnly ? ' active' : ''}`}
            onClick={() => changeFilter(true)}
            aria-pressed={unreadOnly}
          >
            Non lues
            {unreadCount > 0 && <span className="notification-filter-count">{unreadCount}</span>}
          </button>
        </div>

        <span className="notification-total">
          {totalElements} notification{totalElements > 1 ? 's' : ''}
        </span>
      </div>

      {(error || actionError) && (
        <div className="notification-error">
          <AlertTriangle size={18} />
          <span>{error || actionError}</span>
        </div>
      )}

      {loading ? (
        <div className="card">
          <Loading message="Chargement des notifications..." />
        </div>
      ) : notifications.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Bell}
            title={unreadOnly ? 'Aucune notification non lue' : 'Aucune notification'}
            description={
              unreadOnly
                ? 'Toutes vos notifications ont été lues.'
                : 'Les événements liés à vos incidents, chartes et interventions apparaîtront ici.'
            }
          />
        </div>
      ) : (
        <>
          <div className="notification-list">
            {notifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                pending={pendingId === notification.id}
                onMarkAsRead={handleMarkAsRead}
                onDelete={handleDelete}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="data-table-pagination notification-pagination">
              <span>
                Page {page + 1} sur {totalPages}
              </span>
              <div className="notification-pagination-actions">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={page <= 0}
                  onClick={() => setPage((current) => Math.max(0, current - 1))}
                >
                  <ChevronLeft size={15} /> Précédent
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Suivant <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default NotificationsPage
