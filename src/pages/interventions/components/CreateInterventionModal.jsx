import React, { useState, useEffect } from 'react'
import Modal from '../../../components/common/Modal'
import Button from '../../../components/common/Button'
import Input from '../../../components/common/Input'
import interventionService from '../../../services/interventionService'
import userService from '../../../services/userService'
import { useAuth } from '../../../context/AuthContext'
import { mergeMutationResponse } from '../../../utils/formatters'
import { AlertCircle, Calendar, UserCheck, CheckCircle2 } from 'lucide-react'

export const CreateInterventionModal = ({
  isOpen,
  onClose,
  onSuccess,
  charter = null,
  initialCharterId = null
}) => {
  const { isAdmin, isManager } = useAuth()
  const [charterId, setCharterId] = useState(charter?.id || initialCharterId || '')
  const [scheduledStartDate, setScheduledStartDate] = useState('')
  const [assignedAgentId, setAssignedAgentId] = useState('')
  const [agents, setAgents] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [agentLoading, setAgentLoading] = useState(false)

  useEffect(() => {
    if (charter?.id) {
      setCharterId(charter.id)
    } else if (initialCharterId) {
      setCharterId(initialCharterId)
    }
  }, [charter, initialCharterId])

  useEffect(() => {
    if (isOpen && (isAdmin || isManager)) {
      setAgentLoading(true)
      userService.getAssignableAgents()
        .then((res) => {
          setAgents(Array.isArray(res) ? res : [])
        })
        .catch(() => {
          setAgents([])
        })
        .finally(() => {
          setAgentLoading(false)
        })
    }
  }, [isOpen, isAdmin, isManager])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const parsedCharterId = Number(charterId)
    if (!parsedCharterId || isNaN(parsedCharterId)) {
      setError('L\'identifiant de la charte d\'intervention est obligatoire.')
      return
    }

    setLoading(true)
    try {
      const payload = {
        charterId: parsedCharterId
      }

      if (assignedAgentId) {
        payload.assignedAgentId = Number(assignedAgentId)
      }

      if (scheduledStartDate) {
        payload.scheduledStartDate = scheduledStartDate
      }

      const created = await interventionService.createIntervention(payload)
      onSuccess(mergeMutationResponse(null, created, {}, 'intervention'))
      onClose()
    } catch (err) {
      setError(err.message || 'Impossible de créer l\'intervention')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Planifier une nouvelle intervention"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Annuler
          </Button>
          <Button variant="primary" onClick={handleSubmit} loading={loading}>
            Créer l'intervention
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

        {charter ? (
          <div className="intervention-alert intervention-alert-info">
            <CheckCircle2 size={18} />
            <div>
              <div style={{ fontWeight: 600 }}>Charte sélectionnée : #{charter.id} - {charter.title}</div>
              <div style={{ fontSize: '0.75rem', marginTop: '2px' }}>
                Incident rattaché : {charter.incidentReference || `#${charter.incidentId}`}
              </div>
            </div>
          </div>
        ) : (
          <Input
            label="Identifiant de la charte validée *"
            type="number"
            value={charterId}
            onChange={(e) => setCharterId(e.target.value)}
            placeholder="Ex : 12"
            required
            helperText="La charte doit impérativement avoir été validée par un manager ou un administrateur."
          />
        )}

        <div>
          <label className="input-label" htmlFor="scheduledStartDate">
            Date et heure de début prévues (optionnel)
          </label>
          <div style={{ position: 'relative' }}>
            <input
              id="scheduledStartDate"
              type="datetime-local"
              className="input-field"
              value={scheduledStartDate}
              onChange={(e) => setScheduledStartDate(e.target.value)}
            />
          </div>
          <span className="input-helper-text">
            Si non renseignée, l'intervention pourra être démarrée manuellement.
          </span>
        </div>

        <div>
          <label className="input-label" htmlFor="assignedAgentSelect">
            Agent technique assigné (optionnel)
          </label>
          {isAdmin || isManager ? (
            <select
              id="assignedAgentSelect"
              className="intervention-select-filter"
              style={{ width: '100%' }}
              value={assignedAgentId}
              onChange={(e) => setAssignedAgentId(e.target.value)}
              disabled={agentLoading}
            >
              <option value="">Sélectionner un agent (optionnel)</option>
              {agents.map((ag) => (
                <option key={ag.id} value={ag.id}>
                  {`${ag.firstName || ''} ${ag.lastName || ''}`.trim() || ag.email} ({ag.serviceName || 'Sans service'})
                </option>
              ))}
            </select>
          ) : (
            <input
              id="assignedAgentSelect"
              type="number"
              className="input-field"
              placeholder="Identifiant de l'agent (optionnel)"
              value={assignedAgentId}
              onChange={(e) => setAssignedAgentId(e.target.value)}
            />
          )}
          <span className="input-helper-text">
            Si un agent est affecté dès la création, le statut initial sera "AFFECTÉE", sinon "PLANIFIÉE".
          </span>
        </div>
      </form>
    </Modal>
  )
}

export default CreateInterventionModal
