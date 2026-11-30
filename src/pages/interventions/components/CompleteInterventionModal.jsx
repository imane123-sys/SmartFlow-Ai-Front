import React, { useState } from 'react'
import Modal from '../../../components/common/Modal'
import Button from '../../../components/common/Button'
import interventionService from '../../../services/interventionService'
import { mergeMutationResponse } from '../../../utils/formatters'
import { AlertCircle, CheckCircle2, AlertTriangle } from 'lucide-react'

export const CompleteInterventionModal = ({
  isOpen,
  onClose,
  onSuccess,
  intervention
}) => {
  const [report, setReport] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const hasUnfinishedSteps = intervention?.steps?.some((s) => s.status !== 'TERMINEE')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const trimmed = report.trim()
    if (!trimmed || trimmed.length < 10) {
      setError('Le compte rendu est obligatoire et doit contenir au moins 10 caractères.')
      return
    }

    if (trimmed.length > 3000) {
      setError('Le compte rendu ne peut pas dépasser 3000 caractères.')
      return
    }

    setLoading(true)
    try {
      const updated = await interventionService.completeIntervention(intervention.id, {
        report: trimmed
      })
      onSuccess(mergeMutationResponse(intervention, updated, {}, 'intervention'))
      onClose()
    } catch (err) {
      setError(err.message || 'Impossible de clôturer l\'intervention')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Clôturer l'intervention - ${intervention?.reference || ''}`}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Annuler
          </Button>
          <Button
            variant="success"
            onClick={handleSubmit}
            loading={loading}
            disabled={hasUnfinishedSteps}
          >
            Valider la clôture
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

        {hasUnfinishedSteps ? (
          <div className="intervention-alert intervention-alert-error">
            <AlertTriangle size={18} />
            <div>
              <strong>Action bloquée :</strong> Toutes les étapes de l'intervention doivent être marquées comme terminées avant la clôture finale.
            </div>
          </div>
        ) : (
          <div className="intervention-alert intervention-alert-info">
            <CheckCircle2 size={18} />
            <div>
              La clôture de cette intervention marquera l'incident rattaché ({intervention?.incidentReference}) comme <strong>RÉSOLU</strong> et horodatera la fin d'intervention.
            </div>
          </div>
        )}

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <label className="input-label" htmlFor="interventionReport" style={{ margin: 0 }}>
              Compte rendu d'intervention *
            </label>
            <span style={{ fontSize: '0.75rem', color: report.length >= 10 && report.length <= 3000 ? 'var(--color-success)' : 'var(--color-text-muted)' }}>
              {report.length} / 3000 caractères (min. 10)
            </span>
          </div>
          <textarea
            id="interventionReport"
            className="input-field"
            rows={5}
            placeholder="Détaillez le travail exécuté, les pièces remplacées, les vérifications fonctionnelles et toute consigne particulière..."
            value={report}
            onChange={(e) => setReport(e.target.value)}
            disabled={hasUnfinishedSteps || loading}
            required
          />
        </div>
      </form>
    </Modal>
  )
}

export default CompleteInterventionModal
