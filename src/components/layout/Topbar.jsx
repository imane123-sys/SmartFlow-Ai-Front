import React from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { LogOut, Bell } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useNotifications } from '../../context/NotificationContext'

export const Topbar = () => {
  const { user, logout } = useAuth()
  const { unreadCount } = useNotifications()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const userInitials = user?.firstName && user?.lastName
    ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase()
    : 'U'

  return (
    <header className="topbar">
      <div className="topbar-left">
        <span style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
          {user?.serviceName ? `Pôle : ${user.serviceName}` : 'Portail SmartFlow AI'}
        </span>
      </div>

      <div className="topbar-right">
        <Link
          to="/notifications"
          className="btn btn-outline btn-sm"
          style={{ position: 'relative', padding: '8px' }}
          aria-label={unreadCount > 0 ? `${unreadCount} notifications non lues` : 'Notifications'}
          title={unreadCount > 0 ? `${unreadCount} notifications non lues` : 'Notifications'}
        >
          <Bell size={16} />
          {unreadCount > 0 && (
            <span className="topbar-notification-badge">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Link>

        <div className="topbar-user">
          <div className="topbar-avatar">{userInitials}</div>
          <div className="topbar-user-info">
            <span className="topbar-user-name">
              {user?.firstName} {user?.lastName}
            </span>
            <span className="topbar-user-role">{user?.role}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="btn btn-outline btn-sm"
          title="Déconnexion"
        >
          <LogOut size={16} />
          <span>Déconnexion</span>
        </button>
      </div>
    </header>
  )
}

export default Topbar
