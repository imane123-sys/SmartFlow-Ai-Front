import React, { useState, useEffect, useCallback } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Wrench,
  Play,
  CheckCircle2,
  AlertTriangle,
  Clock,
  UserCheck,
  FileText,
  AlertCircle,
  ExternalLink,
  RotateCcw,
  Ban,
  Check,
  Edit,
  ShieldAlert
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import interventionService from '../../services/interventionService'
import Button from '../../components/common/Button'
import StatusBadge from '../../components/common/StatusBadge'
import Loading from '../../components/common/Loading'
import Modal from '../../components/common/Modal'
import AssignAgentModal from './components/AssignAgentModal'
import StepExecutionModal from './components/StepExecutionModal'
import CompleteInterventionModal from './components/CompleteInterventionModal'
import CancelInterventionModal from './components/CancelInterventionModal'
import { formatDateTime, mergeMutationResponse } from '../../utils/formatters'

export const InterventionDetailsPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, isAdmin, isManager, isAgent } = useAuth()

  const [intervention, setIntervention] = useState(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false)
  const [isCompleteModalOpen, setIsCompleteModalOpen] = useState(false)
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false)
  const [isStartConfirmOpen, setIsStartConfirmOpen] = useState(false)

  const [selectedStep, setSelectedStep] = useState(null)
  const [stepModalMode, setStepModalMode] = useState('edit')
  const [isStepModalOpen, setIsStepModalOpen] = useState(false)

  const fetchIntervention = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await interventionService.getInterventionById(id)
      setIntervention(mergeMutationResponse(null, data, {}, 'intervention'))
    } catch (err) {
      setError(err.message || 'Impossible de charger les détails de l\'intervention')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchIntervention()
  }, [fetchIntervention])

  const canOperate = Boolean(
    isAdmin ||
    isManager ||
    (isAgent && intervention?.assignedAgentId === user?.id)
  )

  const canAssign = Boolean(isAdmin || isManager)
  const canCancel = Boolean((isAdmin || isManager) && intervention && !['TERMINEE', 'ANNULEE'].includes(intervention.status))
  const canStart = Boolean(canOperate && intervention && ['PLANIFIEE', 'AFFECTEE'].includes(intervention.status))
  const canComplete = Boolean(canOperate && intervention && ['EN_COURS', 'EN_ATTENTE'].includes(intervention.status))
  const canEditSteps = Boolean(canOperate && intervention && ['EN_COURS', 'EN_ATTENTE'].includes(intervention.status))

  const handleStartIntervention = async () => {
    setActionLoading(true)
    setError('')
    try {
      const updated = await interventionService.startIntervention(intervention.id)
      setIntervention((current) => mergeMutationResponse(current, updated, {}, 'intervention'))
      setSuccess('L\'intervention a été démarrée avec succès.')
      setIsStartConfirmOpen(false)
      setTimeout(() => setSuccess(''), 5000)
    } catch (err) {
      setError(err.message || 'Impossible de démarrer l\'intervention')
    } finally {
      setActionLoading(false)
    }
  }

  const handleQuickStartStep = async (step) => {
    setActionLoading(true)
    setError('')
    try {
      const updated = await interventionService.updateStep(intervention.id, step.id, {
        status: 'EN_COURS'
      })
      setIntervention((current) => mergeMutationResponse(current, updated, {}, 'intervention'))
      setSuccess(`L'étape ${step.stepOrder} est désormais en cours d'exécution.`)
      setTimeout(() => setSuccess(''), 4000)
    } catch (err) {
      setError(err.message || 'Impossible de démarrer l\'étape')
    } finally {
      setActionLoading(false)
    }
  }

  const handleQuickUnblockStep = async (step) => {
    setActionLoading(true)
    setError('')
    try {
      const updated = await interventionService.updateStep(intervention.id, step.id, {
        status: 'EN_COURS'
      })
      setIntervention((current) => mergeMutationResponse(current, updated, {}, 'intervention'))
      setSuccess(`L'étape ${step.stepOrder} a été débloquée et repasse en cours.`)
      setTimeout(() => setSuccess(''), 4000)
    } catch (err) {
      setError(err.message || 'Impossible de débloquer l\'étape')
    } finally {
      setActionLoading(false)
    }
  }

  const openStepModal = (step, mode) => {
    setSelectedStep(step)
    setStepModalMode(mode)
    setIsStepModalOpen(true)
  }

  if (loading) {
    return <Loading message="Chargement des informations de l'intervention..." />
  }

  if (!intervention) {
    return (
      <div>
        <div style={{ marginBottom: '16px' }}>
          <Link to="/interventions" className="btn btn-outline btn-sm">
            <ArrowLeft size={16} /> Retour aux interventions
          </Link>
        </div>
        <div className="card">
          <div className="intervention-alert intervention-alert-error">
            <AlertCircle size={18} />
            <span>{error || 'Intervention introuvable ou accès non autorisé.'}</span>
          </div>
        </div>
      </div>
    )
  }

  const steps = Array.isArray(intervention.steps)
    ? [...intervention.steps].sort((a, b) => (a.stepOrder || 0) - (b.stepOrder || 0))
    : []

  const completedStepsCount = steps.filter((s) => s.status === 'TERMINEE').length
  const totalStepsCount = steps.length
  const progressPercent = totalStepsCount > 0 ? Math.round((completedStepsCount / totalStepsCount) * 100) : 0

  return (
    <div>
      <div style={{ marginBottom: '16px' }}>
        <Link to="/interventions" className="btn btn-outline btn-sm">
          <ArrowLeft size={16} /> Retour aux interventions
        </Link>
      </div>

      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <h1 className="page-title">{intervention.reference}</h1>
            <StatusBadge value={intervention.status} type="interventionStatus" />
          </div>
          <p className="page-subtitle">
            Rattachée à l'incident {intervention.incidentReference} — {intervention.incidentTitle}
          </p>
        </div>

        <div className="intervention-action-bar">
          {canStart && (
            <Button
              variant="primary"
              icon={Play}
              onClick={() => setIsStartConfirmOpen(true)}
              loading={actionLoading}
            >
              Démarrer l'intervention
            </Button>
          )}

          {canComplete && (
            <Button
              variant="success"
              icon={CheckCircle2}
              onClick={() => setIsCompleteModalOpen(true)}
              disabled={completedStepsCount < totalStepsCount}
            >
              Clôturer l'intervention
            </Button>
          )}

          {canAssign && (
            <Button
              variant="outline"
              icon={UserCheck}
              onClick={() => setIsAssignModalOpen(true)}
              disabled={['TERMINEE', 'ANNULEE'].includes(intervention.status)}
            >
              {intervention.assignedAgentId ? 'Réaffecter l\'agent' : 'Affecter un agent'}
            </Button>
          )}

          {canCancel && (
            <Button
              variant="danger"
              icon={Ban}
              onClick={() => setIsCancelModalOpen(true)}
            >
              Annuler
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
          <CheckCircle2 size={18} />
          <span>{success}</span>
        </div>
      )}

      {intervention.status === 'EN_ATTENTE' && (
        <div className="intervention-alert intervention-alert-warning">
          <AlertTriangle size={18} />
          <div>
            <strong>Intervention en attente :</strong> Au moins une étape est actuellement bloquée sur le terrain. L'incident associé est également placé en attente.
          </div>
        </div>
      )}

      <div className="intervention-detail-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="card">
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 className="card-title">Avancement des étapes d'intervention</h3>
              <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--color-navy-800)' }}>
                {completedStepsCount} / {totalStepsCount} étape(s) terminée(s) ({progressPercent}%)
              </span>
            </div>

            <div className="intervention-progress-track">
              <div
                className="intervention-progress-fill"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {steps.length === 0 ? (
              <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                Aucune étape définie pour cette intervention.
              </div>
            ) : (
              <div className="intervention-step-list" style={{ marginTop: '16px' }}>
                {steps.map((step) => {
                  const statusClass = step.status ? `status-${step.status.toLowerCase().replace('_', '-')}` : ''
                  return (
                    <div key={step.id} className={`intervention-step-card ${statusClass}`}>
                      <div className="intervention-step-header">
                        <div className="intervention-step-title-group">
                          <div className="intervention-step-number">{step.stepOrder}</div>
                          <div>
                            <div className="intervention-step-title">{step.title}</div>
                          </div>
                        </div>
                        <StatusBadge value={step.status} type="stepStatus" />
                      </div>

                      <div className="intervention-step-body">
                        {step.description}
                      </div>

                      {step.status === 'BLOQUEE' && step.blockReason && (
                        <div className="intervention-step-block-alert">
                          <AlertTriangle size={16} />
                          <div>
                            <strong>Motif de blocage : </strong>
                            {step.blockReason}
                          </div>
                        </div>
                      )}

                      {step.agentNotes && (
                        <div className="intervention-step-notes-box">
                          <strong>Notes de terrain : </strong>
                          {step.agentNotes}
                        </div>
                      )}

                      <div className="intervention-step-meta">
                        {step.estimatedDurationMinutes && (
                          <div className="intervention-step-meta-item">
                            <Clock size={14} />
                            <span>Estimé : {step.estimatedDurationMinutes} min</span>
                          </div>
                        )}
                        {step.actualDurationMinutes && (
                          <div className="intervention-step-meta-item">
                            <Check size={14} />
                            <span>Réel : {step.actualDurationMinutes} min</span>
                          </div>
                        )}
                        {step.startedAt && (
                          <div className="intervention-step-meta-item">
                            <span>Début : {formatDateTime(step.startedAt)}</span>
                          </div>
                        )}
                        {step.completedAt && (
                          <div className="intervention-step-meta-item">
                            <span>Fin : {formatDateTime(step.completedAt)}</span>
                          </div>
                        )}
                      </div>

                      {canEditSteps && (
                        <div className="intervention-step-actions">
                          {step.status === 'A_FAIRE' && (
                            <Button
                              variant="primary"
                              size="sm"
                              icon={Play}
                              onClick={() => handleQuickStartStep(step)}
                              loading={actionLoading}
                            >
                              Démarrer l'étape
                            </Button>
                          )}

                          {step.status === 'EN_COURS' && (
                            <>
                              <Button
                                variant="success"
                                size="sm"
                                icon={CheckCircle2}
                                onClick={() => openStepModal(step, 'complete')}
                              >
                                Terminer l'étape
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                icon={AlertTriangle}
                                onClick={() => openStepModal(step, 'block')}
                              >
                                Signaler blocage
                              </Button>
                            </>
                          )}

                          {step.status === 'BLOQUEE' && (
                            <Button
                              variant="primary"
                              size="sm"
                              icon={RotateCcw}
                              onClick={() => handleQuickUnblockStep(step)}
                              loading={actionLoading}
                            >
                              Débloquer / Reprendre
                            </Button>
                          )}

                          <Button
                            variant="outline"
                            size="sm"
                            icon={Edit}
                            onClick={() => openStepModal(step, 'edit')}
                          >
                            Modifier notes / durée
                          </Button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {intervention.report && (
            <div className="card">
              <div className="card-header" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle2 size={18} style={{ color: 'var(--color-success)' }} />
                <h3 className="card-title">Compte rendu d'intervention</h3>
              </div>
              <div className="intervention-report-preview">
                {intervention.report}
              </div>
            </div>
          )}

          {intervention.cancellationReason && (
            <div className="card">
              <div className="card-header" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Ban size={18} style={{ color: 'var(--color-danger)' }} />
                <h3 className="card-title">Motif d'annulation</h3>
              </div>
              <div className="intervention-cancel-preview">
                {intervention.cancellationReason}
              </div>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Informations d'intervention</h3>
            </div>
            <div>
              <div className="intervention-info-row">
                <span className="intervention-info-label">Référence</span>
                <span className="intervention-info-value">{intervention.reference}</span>
              </div>
              <div className="intervention-info-row">
                <span className="intervention-info-label">Statut</span>
                <span className="intervention-info-value">
                  <StatusBadge value={intervention.status} type="interventionStatus" />
                </span>
              </div>
              <div className="intervention-info-row">
                <span className="intervention-info-label">Agent affecté</span>
                <span className="intervention-info-value">
                  {intervention.assignedAgentName || 'Non assigné'}
                </span>
              </div>
              {intervention.assignedAgentEmail && (
                <div className="intervention-info-row">
                  <span className="intervention-info-label">Email agent</span>
                  <span className="intervention-info-value" style={{ fontSize: '0.8125rem' }}>
                    {intervention.assignedAgentEmail}
                  </span>
                </div>
              )}
              <div className="intervention-info-row">
                <span className="intervention-info-label">Planifiée le</span>
                <span className="intervention-info-value">
                  {formatDateTime(intervention.scheduledStartDate)}
                </span>
              </div>
              <div className="intervention-info-row">
                <span className="intervention-info-label">Début effectif</span>
                <span className="intervention-info-value">
                  {formatDateTime(intervention.actualStartDate)}
                </span>
              </div>
              <div className="intervention-info-row">
                <span className="intervention-info-label">Fin effective</span>
                <span className="intervention-info-value">
                  {formatDateTime(intervention.actualEndDate)}
                </span>
              </div>
              <div className="intervention-info-row">
                <span className="intervention-info-label">Créée par</span>
                <span className="intervention-info-value">
                  {intervention.createdByName || '-'}
                </span>
              </div>
              <div className="intervention-info-row">
                <span className="intervention-info-label">Créée le</span>
                <span className="intervention-info-value">
                  {formatDateTime(intervention.createdAt)}
                </span>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 className="card-title">Incident rattaché</h3>
              <Link to={`/incidents/${intervention.incidentId}`} className="intervention-cell-link" style={{ fontSize: '0.8125rem' }}>
                Voir l'incident <ExternalLink size={13} />
              </Link>
            </div>
            <div>
              <div className="intervention-info-row">
                <span className="intervention-info-label">Référence</span>
                <span className="intervention-info-value">{intervention.incidentReference}</span>
              </div>
              <div className="intervention-info-row">
                <span className="intervention-info-label">Titre</span>
                <span className="intervention-info-value" style={{ maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {intervention.incidentTitle}
                </span>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 className="card-title">Charte d'intervention</h3>
              <Link to={`/charters/${intervention.charterId}`} className="intervention-cell-link" style={{ fontSize: '0.8125rem' }}>
                Voir la charte <ExternalLink size={13} />
              </Link>
            </div>
            <div>
              <div className="intervention-info-row">
                <span className="intervention-info-label">Titre</span>
                <span className="intervention-info-value" style={{ maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {intervention.charterTitle || `Charte #${intervention.charterId}`}
                </span>
              </div>
              <div className="intervention-info-row">
                <span className="intervention-info-label">Version</span>
                <span className="intervention-info-value">v{intervention.charterVersion || 1}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={isStartConfirmOpen}
        onClose={() => setIsStartConfirmOpen(false)}
        title="Démarrer l'intervention terrain"
        footer={
          <>
            <Button variant="outline" onClick={() => setIsStartConfirmOpen(false)} disabled={actionLoading}>
              Annuler
            </Button>
            <Button variant="primary" onClick={handleStartIntervention} loading={actionLoading}>
              Confirmer le démarrage
            </Button>
          </>
        }
      >
        <p style={{ color: 'var(--color-text-main)', lineHeight: 1.6 }}>
          Êtes-vous sûr de vouloir démarrer l'exécution de l'intervention <strong>{intervention.reference}</strong> ?
          <br /><br />
          Le statut de l'intervention passera à <strong>EN COURS</strong> et l'incident rattaché ({intervention.incidentReference}) sera également synchronisé au statut <strong>EN COURS</strong>.
        </p>
      </Modal>

      <AssignAgentModal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        intervention={intervention}
        onSuccess={(updated) => {
          const normalized = mergeMutationResponse(intervention, updated, {}, 'intervention')
          setIntervention(normalized)
          setSuccess(normalized?.reference
            ? `L'agent a été affecté à l'intervention ${normalized.reference}.`
            : 'L’agent a été affecté à l’intervention.')
          setTimeout(() => setSuccess(''), 4000)
        }}
      />

      <StepExecutionModal
        isOpen={isStepModalOpen}
        onClose={() => setIsStepModalOpen(false)}
        interventionId={intervention.id}
        intervention={intervention}
        step={selectedStep}
        mode={stepModalMode}
        onSuccess={(updated) => {
          setIntervention((current) => mergeMutationResponse(current, updated, {}, 'intervention'))
          setSuccess('Étape mise à jour avec succès.')
          setTimeout(() => setSuccess(''), 4000)
        }}
      />

      <CompleteInterventionModal
        isOpen={isCompleteModalOpen}
        onClose={() => setIsCompleteModalOpen(false)}
        intervention={intervention}
        onSuccess={(updated) => {
          setIntervention((current) => mergeMutationResponse(current, updated, {}, 'intervention'))
          setSuccess('L\'intervention a été clôturée avec succès et l\'incident est résolu.')
          setTimeout(() => setSuccess(''), 5000)
        }}
      />

      <CancelInterventionModal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        intervention={intervention}
        onSuccess={(updated) => {
          setIntervention((current) => mergeMutationResponse(current, updated, {}, 'intervention'))
          setSuccess('L\'intervention a été annulée avec succès.')
          setTimeout(() => setSuccess(''), 5000)
        }}
      />
    </div>
  )
}

export default InterventionDetailsPage
