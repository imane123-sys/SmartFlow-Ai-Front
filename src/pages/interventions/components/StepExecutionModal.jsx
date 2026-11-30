import React, { useState, useEffect } from 'react'
import Modal from '../../../components/common/Modal'
import Button from '../../../components/common/Button'
import interventionService from '../../../services/interventionService'
import { mergeMutationResponse } from '../../../utils/formatters'
import { AlertCircle, AlertTriangle, CheckCircle, Clock } from 'lucide-react'

export const StepExecutionModal = ({
  isOpen,
  onClose,
  onSuccess,
  interventionId,
  intervention = null,
  step,
  mode = 'edit'
}) => {
  const [status, setStatus] = useState(step?.status || 'A_FAIRE')
  const [blockReason, setBlockReason] = useState(step?.blockReason || '')
  const [agentNotes, setAgentNotes] = useState(step?.agentNotes || '')
  const [actualDurationMinutes, setActualDurationMinutes] = useState(step?.actualDurationMinutes || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (step) {
      if (mode === 'block') {
        setStatus('BLOQUEE')
        setBlockReason(step.blockReason || '')
      } else if (mode === 'complete') {
        setStatus('TERMINEE')
        setBlockReason('')
      } else if (mode === 'start') {
        setStatus('EN_COURS')
        setBlockReason('')
      } else {
        setStatus(step.status || 'A_FAIRE')
        setBlockReason(step.blockReason || '')
      }
      setAgentNotes(step.agentNotes || '')
      setActualDurationMinutes(step.actualDurationMinutes || '')
    }
  }, [step, mode])

  const getTitle = () => {
    if (mode === 'block') return `Signaler un blocage - Étape ${step?.stepOrder} : ${step?.title}`
    if (mode === 'complete') return `Terminer l'étape ${step?.stepOrder} : ${step?.title}`
    if (mode === 'start') return `Démarrer l'étape ${step?.stepOrder} : ${step?.title}`
    return `Mettre à jour l'étape ${step?.stepOrder} : ${step?.title}`
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (status === 'BLOQUEE' && (!blockReason || !blockReason.trim())) {
      setError('Le motif de blocage est obligatoire pour marquer une étape comme bloquée.')
      return
    }

    setLoading(true)
    try {
      const payload = {
        status,
        blockReason: status === 'BLOQUEE' ? blockReason.trim() : null,
        agentNotes: agentNotes ? agentNotes.trim() : null
      }

      if (actualDurationMinutes) {
        const parsed = parseInt(actualDurationMinutes, 10)
        if (parsed > 0) {
          payload.actualDurationMinutes = parsed
        }
      }

      const updated = await interventionService.updateStep(interventionId, step.id, payload)
      onSuccess(mergeMutationResponse(intervention, updated, {}, 'intervention'))
      onClose()
    } catch (err) {
      setError(err.message || 'Impossible de mettre à jour l\'étape')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={getTitle()}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Annuler
          </Button>
          <Button
            variant={status === 'BLOQUEE' ? 'danger' : 'primary'}
            onClick={handleSubmit}
            loading={loading}
          >
            Enregistrer
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {error && (
          <div className="intervention-alert intervention-alert-error">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {mode === 'block' && (
          <div className="intervention-alert intervention-alert-warning">
            <AlertTriangle size={18} />
            <span>
              Marquer cette étape comme bloquée passera l'intervention et l'incident lié au statut EN ATTENTE.
            </span>
          </div>
        )}

        {mode === 'edit' && (
          <div>
            <label className="input-label" htmlFor="stepStatusSelect">
              Statut de l'étape *
            </label>
            <select
              id="stepStatusSelect"
              className="intervention-select-filter"
              style={{ width: '100%' }}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              required
            >
              <option value="A_FAIRE">À faire</option>
              <option value="EN_COURS">En cours</option>
              <option value="TERMINEE">Terminée</option>
              <option value="BLOQUEE">Bloquée</option>
            </select>
          </div>
        )}

        {status === 'BLOQUEE' && (
          <div>
            <label className="input-label" htmlFor="stepBlockReason">
              Motif du blocage *
            </label>
            <textarea
              id="stepBlockReason"
              className="input-field"
              rows={3}
              placeholder="Ex : Pièce de rechange manquante, accès local technique restreint..."
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              required
            />
            <span className="input-helper-text">
              Décrivez précisément la cause du blocage pour l'équipe technique.
            </span>
          </div>
        )}

        <div>
          <label className="input-label" htmlFor="stepActualDuration">
            Durée réelle constatée en minutes (optionnel)
          </label>
          <input
            id="stepActualDuration"
            type="number"
            min="1"
              className="input-field"
              placeholder={step?.estimatedDurationMinutes ? `Estimée : ${step.estimatedDurationMinutes} min` : 'Ex : 45'}
            value={actualDurationMinutes}
            onChange={(e) => setActualDurationMinutes(e.target.value)}
          />
        </div>

        <div>
          <label className="input-label" htmlFor="stepAgentNotes">
            Observations et notes de terrain (optionnel)
          </label>
          <textarea
            id="stepAgentNotes"
              className="input-field"

            rows={3}
            placeholder="Actions réalisées, vérifications effectuées, références de matériel utilisé..."
            value={agentNotes}
            onChange={(e) => setAgentNotes(e.target.value)}
          />
        </div>
      </form>
    </Modal>
  )
}

export default StepExecutionModal
