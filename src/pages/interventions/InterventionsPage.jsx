import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Wrench,
  Search,
  Plus,
  RefreshCw,
  Clock,
  CheckCircle,
  AlertTriangle,
  Play,
  ArrowUpRight,
  Filter,
  AlertCircle
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import interventionService from '../../services/interventionService'
import DataTable from '../../components/common/DataTable'
import Button from '../../components/common/Button'
import StatusBadge from '../../components/common/StatusBadge'
import CreateInterventionModal from './components/CreateInterventionModal'
import { formatDateTime, getMutationEntity } from '../../utils/formatters'

export const InterventionsPage = () => {
  const navigate = useNavigate()
  const { hasAnyRole } = useAuth()
  const canCreate = hasAnyRole(['MANAGER', 'ADMIN'])

  const [interventions, setInterventions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [page, setPage] = useState(0)
  const [size] = useState(10)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)

  const fetchInterventions = useCallback(async (pageIndex = 0) => {
    setLoading(true)
    setError('')
    try {
      const params = {
        page: pageIndex,
        size,
        sort: 'createdAt,desc'
      }

      if (search.trim()) {
        params.search = search.trim()
      }

      if (status) {
        params.status = status
      }

      const res = await interventionService.searchInterventions(params)
      setInterventions(res.content || [])
      setTotalPages(res.totalPages || 0)
      setTotalElements(res.totalElements || 0)
      setPage(res.number || 0)
    } catch (err) {
      setError(err.message || 'Impossible de récupérer la liste des interventions')
      setInterventions([])
    } finally {
      setLoading(false)
    }
  }, [search, status, size])

  useEffect(() => {
    fetchInterventions(0)
  }, [fetchInterventions])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    fetchInterventions(0)
  }

  const handleStatusChange = (e) => {
    setStatus(e.target.value)
    setPage(0)
  }

  const stats = useMemo(() => {
    const inProgress = interventions.filter((item) => item.status === 'EN_COURS').length
    const blocked = interventions.filter((item) => item.status === 'EN_ATTENTE').length
    const completed = interventions.filter((item) => item.status === 'TERMINEE').length
    return { inProgress, blocked, completed }
  }, [interventions])

  const columns = [
    {
      header: 'Référence',
      key: 'reference',
      render: (row) => (
        <div>
          <Link to={`/interventions/${row.id}`} className="intervention-cell-link">
            {row.reference}
          </Link>
          <div className="intervention-cell-secondary">
            Créée le {formatDateTime(row.createdAt)}
          </div>
        </div>
      )
    },
    {
      header: 'Incident rattaché',
      key: 'incidentReference',
      render: (row) => (
        <div>
          <Link to={`/incidents/${row.incidentId}`} className="intervention-cell-link">
            {row.incidentReference}
          </Link>
          <div className="intervention-cell-secondary" style={{ maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {row.incidentTitle || 'Sans titre'}
          </div>
        </div>
      )
    },
    {
      header: 'Charte associée',
      key: 'charterTitle',
      render: (row) => (
        <div>
          <Link to={`/charters/${row.charterId}`} className="intervention-cell-link">
            {row.charterTitle || `Charte #${row.charterId}`}
          </Link>
          <div className="intervention-cell-secondary">
            Version v{row.charterVersion || 1}
          </div>
        </div>
      )
    },
    {
      header: 'Agent technique',
      key: 'assignedAgentName',
      render: (row) => (
        <div>
          {row.assignedAgentName ? (
            <div>
              <div style={{ fontWeight: 600, color: 'var(--color-navy-900)' }}>
                {row.assignedAgentName}
              </div>
              <div className="intervention-cell-secondary">
                {row.assignedAgentEmail}
              </div>
            </div>
          ) : (
            <span style={{ color: 'var(--color-text-muted)', fontStyle: 'italic', fontSize: '0.8125rem' }}>
              Non affecté
            </span>
          )}
        </div>
      )
    },
    {
      header: 'Statut',
      key: 'status',
      render: (row) => <StatusBadge value={row.status} type="interventionStatus" />
    },
    {
      header: 'Planifiée / Débutée',
      key: 'dates',
      render: (row) => (
        <div style={{ fontSize: '0.8125rem' }}>
          {row.actualStartDate ? (
            <div>
              <span style={{ color: 'var(--color-blue-700)', fontWeight: 500 }}>Démarrée : </span>
              {formatDateTime(row.actualStartDate)}
            </div>
          ) : row.scheduledStartDate ? (
            <div>
              <span style={{ color: 'var(--color-text-muted)' }}>Prévue : </span>
              {formatDateTime(row.scheduledStartDate)}
            </div>
          ) : (
            <span style={{ color: 'var(--color-text-muted)' }}>Non programmée</span>
          )}
        </div>
      )
    },
    {
      header: 'Actions',
      key: 'actions',
      render: (row) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate(`/interventions/${row.id}`)}
        >
          Détails <ArrowUpRight size={14} />
        </Button>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Interventions terrain</h1>
          <p className="page-subtitle">
            Planification, exécution pas-à-pas et clôture des interventions rattachées aux incidents
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <Button
            variant="outline"
            icon={RefreshCw}
            onClick={() => fetchInterventions(page)}
            disabled={loading}
          >
            Actualiser
          </Button>
          {canCreate && (
            <Button
              variant="primary"
              icon={Plus}
              onClick={() => setIsCreateModalOpen(true)}
            >
              Planifier une intervention
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="intervention-alert intervention-alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="intervention-alert intervention-alert-success">
          <CheckCircle size={18} />
          <span>{success}</span>
        </div>
      )}

      <div className="intervention-stats-grid">
        <div className="intervention-stat-card">
          <div className="intervention-stat-icon primary">
            <Wrench size={22} />
          </div>
          <div>
            <div className="intervention-stat-value">{totalElements}</div>
            <div className="intervention-stat-label">Total interventions (toutes pages)</div>
          </div>
        </div>

        <div className="intervention-stat-card">
          <div className="intervention-stat-icon primary">
            <Play size={22} />
          </div>
          <div>
            <div className="intervention-stat-value">{stats.inProgress}</div>
            <div className="intervention-stat-label">En cours (page affichée)</div>
          </div>
        </div>

        <div className="intervention-stat-card">
          <div className="intervention-stat-icon warning">
            <AlertTriangle size={22} />
          </div>
          <div>
            <div className="intervention-stat-value">{stats.blocked}</div>
            <div className="intervention-stat-label">En attente / Bloquées (page affichée)</div>
          </div>
        </div>

        <div className="intervention-stat-card">
          <div className="intervention-stat-icon success">
            <CheckCircle size={22} />
          </div>
          <div>
            <div className="intervention-stat-value">{stats.completed}</div>
            <div className="intervention-stat-label">Terminées (page affichée)</div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="intervention-toolbar">
          <form onSubmit={handleSearchSubmit} className="intervention-filters">
            <div className="intervention-search-wrapper">
              <Search size={16} />
              <input
                type="text"
                className="intervention-search-input"
                placeholder="Rechercher par référence, titre d'incident, compte rendu..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="intervention-select-filter"
              value={status}
              onChange={handleStatusChange}
            >
              <option value="">Tous les statuts</option>
              <option value="PLANIFIEE">Planifiée</option>
              <option value="AFFECTEE">Affectée</option>
              <option value="EN_COURS">En cours</option>
              <option value="EN_ATTENTE">En attente</option>
              <option value="TERMINEE">Terminée</option>
              <option value="ANNULEE">Annulée</option>
            </select>

            <Button type="submit" variant="outline" size="sm">
              Filtrer
            </Button>
          </form>
        </div>

        <DataTable
          columns={columns}
          data={interventions}
          loading={loading}
          emptyTitle="Aucune intervention trouvée"
          emptyDescription="Aucune intervention ne correspond aux critères de recherche actuels ou vous n'avez pas d'intervention affectée."
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          onPageChange={(newPageIndex) => fetchInterventions(newPageIndex)}
        />
      </div>

      <CreateInterventionModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={(created) => {
          const reference = getMutationEntity(created, 'intervention')?.reference
          setSuccess(reference
            ? `L'intervention ${reference} a été créée avec succès.`
            : 'L’intervention a été créée avec succès.')
          fetchInterventions(0)
          setTimeout(() => setSuccess(''), 5000)
        }}
      />
    </div>
  )
}

export default InterventionsPage
