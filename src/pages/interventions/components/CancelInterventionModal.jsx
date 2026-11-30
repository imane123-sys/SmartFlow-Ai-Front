import React, { useState } from 'react'
import Modal from '../../../components/common/Modal'
import Button from '../../../components/common/Button'
import interventionService from '../../../services/interventionService'
import { mergeMutationResponse } from '../../../utils/formatters'
import { AlertCircle, AlertTriangle } from 'lucide-react'

export const CancelInterventionModal = ({
  isOpen,
  onClose,
  onSuccess,
  intervention
}) => {
  const [cancellationReason, setCancellationReason] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const trimmed = cancellationReason.trim()
    if (!trimmed || trimmed.length < 5) {
      setError('Le motif d\'annulation est obligatoire et doit contenir au moins 5 caractères.')
      return
    }

    if (trimmed.length > 1000) {
      setError('Le motif d\'annulation ne peut pas dépasser 1000 caractères.')
      return
    }

    setLoading(true)
    try {
      const updated = await interventionService.cancelIntervention(intervention.id, {
        cancellationReason: trimmed
      })
      onSuccess(mergeMutationResponse(intervention, updated, {}, 'intervention'))
      onClose()
    } catch (err) {
      setError(err.message || 'Impossible d\'annuler l\'intervention')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Annuler l'intervention - ${intervention?.reference || ''}`}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Retour
          </Button>
          <Button variant="danger" onClick={handleSubmit} loading={loading}>
            Confirmer l'annulation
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

        <div className="intervention-alert intervention-alert-warning">
          <AlertTriangle size={18} />
          <span>
            Cette action est irréversible. L'intervention passera au statut <strong>ANNULÉE</strong> avec le motif renseigné.
          </span>
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <label className="input-label" htmlFor="cancellationReason" style={{ margin: 0 }}>
              Motif de l'annulation *
            </label>
            <span style={{ fontSize: '0.75rem', color: cancellationReason.length >= 5 ? 'var(--color-text-muted)' : 'var(--color-danger)' }}>
              {cancellationReason.length} / 1000 caractères (min. 5)
            </span>
          </div>
          <textarea
            id="cancellationReason"
            className="input-field"
            rows={4}
            placeholder="Expliquez la raison de l'annulation (doublon, incident non reproductible, changement de planning...)"
            value={cancellationReason}
            onChange={(e) => setCancellationReason(e.target.value)}
            disabled={loading}
            required
          />
        </div>
      </form>
    </Modal>
  )
}

export default CancelInterventionModal
