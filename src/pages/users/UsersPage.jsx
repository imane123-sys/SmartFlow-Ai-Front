import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Pencil,
  PlusCircle,
  RotateCw,
  Search,
  Trash2,
  UserCheck,
  UserX
} from 'lucide-react'
import userService from '../../services/userService'
import serviceService from '../../services/serviceService'
import DataTable from '../../components/common/DataTable'
import Button from '../../components/common/Button'
import StatusBadge from '../../components/common/StatusBadge'
import UserFormModal from './components/UserFormModal'
import { formatDate } from '../../utils/formatters'

const PAGE_SIZE = 10

const ROLE_FILTERS = [
  { value: '', label: 'Tous les rôles' },
  { value: 'ADMIN', label: 'Administrateur' },
  { value: 'MANAGER', label: 'Manager' },
  { value: 'AGENT', label: 'Agent technique' },
  { value: 'EMPLOYEE', label: 'Employé' }
]

const ACTIVE_FILTERS = [
  { value: '', label: 'Tous les statuts' },
  { value: 'true', label: 'Comptes actifs' },
  { value: 'false', label: 'Comptes inactifs' }
]

const getInitials = (user) => {
  const first = user?.firstName?.trim()?.[0] || ''
  const last = user?.lastName?.trim()?.[0] || ''
  const initials = `${first}${last}`.toUpperCase()
  return initials || user?.email?.trim()?.[0]?.toUpperCase() || '?'
}

const normalizeUsers = (response) => {
  if (Array.isArray(response)) return response
  if (Array.isArray(response?.content)) return response.content
  return []
}

export const UsersPage = () => {
  const [users, setUsers] = useState([])
  const [services, setServices] = useState([])

  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [serviceId, setServiceId] = useState('')
  const [activeFilter, setActiveFilter] = useState('')
  const [page, setPage] = useState(0)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [pendingId, setPendingId] = useState(null)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState(null)

  const showSuccess = useCallback((message) => {
    setSuccess(message)
    window.setTimeout(() => setSuccess(''), 4000)
  }, [])

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await userService.getAllUsers()
      setUsers(normalizeUsers(response))
    } catch (fetchError) {
      setError(fetchError.message || 'Impossible de récupérer la liste des utilisateurs')
      setUsers([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  useEffect(() => {
    const loadServices = async () => {
      try {
        const response = await serviceService.getAllServices({ activeOnly: true })
        setServices(Array.isArray(response) ? response : response?.content || [])
      } catch {
        setServices([])
      }
    }
    loadServices()
  }, [])

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase()

    return users.filter((user) => {
      if (role && user.role !== role) return false
      if (serviceId && String(user.serviceId) !== String(serviceId)) return false
      if (activeFilter !== '' && String(user.active !== false) !== activeFilter) return false

      if (term) {
        const haystack = [user.firstName, user.lastName, user.email]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(term)) return false
      }

      return true
    })
  }, [users, search, role, serviceId, activeFilter])

  const totalElements = filteredUsers.length
  const totalPages = Math.max(1, Math.ceil(totalElements / PAGE_SIZE))
  const safePage = Math.min(page, totalPages - 1)
  const pageUsers = useMemo(
    () => filteredUsers.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE),
    [filteredUsers, safePage]
  )

  const resetFilters = () => {
    setSearch('')
    setRole('')
    setServiceId('')
    setActiveFilter('')
    setPage(0)
  }

  const openCreateModal = () => {
    setEditingUser(null)
    setIsModalOpen(true)
  }

  const openEditModal = (user) => {
    setEditingUser(user)
    setIsModalOpen(true)
  }

  const handleSaved = (savedUser, wasEditing) => {
    if (wasEditing) {
      setUsers((current) =>
        current.map((item) =>
          item.id === editingUser?.id ? { ...item, ...(savedUser || {}) } : item
        )
      )
      showSuccess('Utilisateur mis à jour avec succès.')
    } else {
      fetchUsers()
      showSuccess('Utilisateur créé avec succès.')
    }
  }

  const handleToggleStatus = async (user) => {
    setPendingId(user.id)
    setError('')

    try {
      const updated = await userService.toggleUserStatus(user.id)
      setUsers((current) =>
        current.map((item) => {
          if (item.id !== user.id) return item
          const nextActive =
            updated && typeof updated.active === 'boolean' ? updated.active : item.active === false
          return { ...item, ...(updated || {}), active: nextActive }
        })
      )
      showSuccess(
        user.active === false ? 'Compte activé avec succès.' : 'Compte désactivé avec succès.'
      )
    } catch (toggleError) {
      setError(toggleError.message || 'Impossible de modifier le statut du compte')
    } finally {
      setPendingId(null)
    }
  }

  const handleDelete = async (user) => {
    const label = `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email
    if (!window.confirm(`Supprimer définitivement le compte de ${label} ?`)) {
      return
    }

    setPendingId(user.id)
    setError('')

    try {
      await userService.deleteUser(user.id)
      setUsers((current) => current.filter((item) => item.id !== user.id))
      showSuccess('Utilisateur supprimé avec succès.')
    } catch (deleteError) {
      setError(deleteError.message || "Impossible de supprimer l'utilisateur")
    } finally {
      setPendingId(null)
    }
  }

  const columns = [
    {
      key: 'identity',
      header: 'Utilisateur',
      render: (row) => (
        <div className="user-cell">
          <span className="user-avatar">{getInitials(row)}</span>
          <div className="user-identity">
            <span className="user-name">
              {`${row.firstName || ''} ${row.lastName || ''}`.trim() || 'Sans nom'}
            </span>
            <span className="user-email">{row.email || '-'}</span>
          </div>
        </div>
      )
    },
    {
      key: 'role',
      header: 'Rôle',
      width: '130px',
      render: (row) => <StatusBadge value={row.role} type="role" />
    },
    {
      key: 'serviceName',
      header: 'Service / Pôle',
      render: (row) => (
        <span style={{ color: row.serviceName ? 'var(--color-text-main)' : 'var(--color-text-light)' }}>
          {row.serviceName || 'Aucun'}
        </span>
      )
    },
    {
      key: 'active',
      header: 'Statut',
      width: '110px',
      render: (row) => {
        const isActive = row.active !== false
        return (
          <span className={`user-status ${isActive ? 'user-status-active' : ''}`}>
            <span className="user-status-dot" />
            {isActive ? 'Actif' : 'Inactif'}
          </span>
        )
      }
    },
    {
      key: 'createdAt',
      header: 'Créé le',
      width: '120px',
      render: (row) => (row.createdAt ? formatDate(row.createdAt) : '-')
    },
    {
      key: 'actions',
      header: 'Actions',
      width: '150px',
      render: (row) => {
        const isActive = row.active !== false
        const isPending = pendingId === row.id

        return (
          <div className="user-row-actions">
            <button
              type="button"
              className="user-row-action"
              onClick={() => openEditModal(row)}
              disabled={isPending}
              title="Modifier"
              aria-label="Modifier l'utilisateur"
            >
              <Pencil size={15} />
            </button>
            <button
              type="button"
              className="user-row-action"
              onClick={() => handleToggleStatus(row)}
              disabled={isPending}
              title={isActive ? 'Désactiver le compte' : 'Activer le compte'}
              aria-label={isActive ? 'Désactiver le compte' : 'Activer le compte'}
            >
              {isActive ? <UserX size={15} /> : <UserCheck size={15} />}
            </button>
            <button
              type="button"
              className="user-row-action user-row-action-danger"
              onClick={() => handleDelete(row)}
              disabled={isPending}
              title="Supprimer"
              aria-label="Supprimer l'utilisateur"
            >
              <Trash2 size={15} />
            </button>
          </div>
        )
      }
    }
  ]

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Gestion des utilisateurs</h1>
          <p className="page-subtitle">
            Administration des comptes collaborateurs, attribution des pôles et des rôles
          </p>
        </div>

        <Button variant="primary" size="md" icon={PlusCircle} onClick={openCreateModal}>
          Nouvel utilisateur
        </Button>
      </div>

      <div className="filter-toolbar">
        <div className="filter-row">
          <div className="filter-item" style={{ minWidth: '260px' }}>
            <div className="input-wrapper">
              <span className="input-icon-left">
                <Search size={16} />
              </span>
              <input
                type="text"
                className="input-field has-icon-left"
                placeholder="Rechercher par nom ou email..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(0)
                }}
              />
            </div>
          </div>

          <div className="filter-item">
            <select
              className="filter-select"
              value={role}
              onChange={(e) => {
                setRole(e.target.value)
                setPage(0)
              }}
            >
              {ROLE_FILTERS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-item">
            <select
              className="filter-select"
              value={serviceId}
              onChange={(e) => {
                setServiceId(e.target.value)
                setPage(0)
              }}
            >
              <option value="">Tous les services</option>
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-item">
            <select
              className="filter-select"
              value={activeFilter}
              onChange={(e) => {
                setActiveFilter(e.target.value)
                setPage(0)
              }}
            >
              {ACTIVE_FILTERS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={resetFilters}
            title="Réinitialiser les filtres"
          >
            Réinitialiser
          </button>

          <Button
            variant="outline"
            size="sm"
            icon={RotateCw}
            onClick={fetchUsers}
            disabled={loading}
          >
            Actualiser
          </Button>
        </div>
      </div>

      {error && (
        <div className="user-banner user-banner-danger">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="user-banner user-banner-success">
          <CheckCircle2 size={18} />
          <span>{success}</span>
        </div>
      )}

      <DataTable
        columns={columns}
        data={pageUsers}
        loading={loading}
        emptyTitle="Aucun utilisateur trouvé"
        emptyDescription="Aucun compte ne correspond aux critères de recherche sélectionnés."
        page={safePage}
        totalPages={totalPages}
        totalElements={totalElements}
        onPageChange={(newPage) => setPage(newPage)}
      />

      <UserFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleSaved}
        user={editingUser}
        services={services}
      />
    </div>
  )
}

export default UsersPage
