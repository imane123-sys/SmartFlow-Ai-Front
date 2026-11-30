import React, { useState, useEffect } from 'react'
import Modal from '../../../components/common/Modal'
import Button from '../../../components/common/Button'
import interventionService from '../../../services/interventionService'
import userService from '../../../services/userService'
import { useAuth } from '../../../context/AuthContext'
import { mergeMutationResponse } from '../../../utils/formatters'
import { AlertCircle, UserCheck } from 'lucide-react'

export const AssignAgentModal = ({
  isOpen,
  onClose,
  onSuccess,
  intervention
}) => {
  const { isAdmin, isManager } = useAuth()
  const [agentId, setAgentId] = useState(intervention?.assignedAgentId || '')
  const [agents, setAgents] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [agentLoading, setAgentLoading] = useState(false)

  useEffect(() => {
    if (intervention?.assignedAgentId) {
      setAgentId(intervention.assignedAgentId)
    }
  }, [intervention])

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

    const parsedAgentId = Number(agentId)
    if (!parsedAgentId || isNaN(parsedAgentId)) {
      setError('Veuillez sélectionner ou renseigner un agent technique valide.')
      return
    }

    setLoading(true)
    try {
      const updated = await interventionService.assignAgent(intervention.id, {
        agentId: parsedAgentId
      })
      onSuccess(mergeMutationResponse(intervention, updated, {}, 'intervention'))
      onClose()
    } catch (err) {
      setError(err.message || 'Impossible d\'affecter l\'agent à l\'intervention')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Affecter un agent - ${intervention?.reference || ''}`}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Annuler
          </Button>
          <Button variant="primary" onClick={handleSubmit} loading={loading}>
            Confirmer l'affectation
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

        <div>
          <label className="input-label" htmlFor="agentSelectModal">
            Sélection de l'agent technique *
          </label>
          {isAdmin || isManager ? (
            <select
              id="agentSelectModal"
              className="intervention-select-filter"
              style={{ width: '100%' }}
              value={agentId}
              onChange={(e) => setAgentId(e.target.value)}
              disabled={agentLoading}
              required
            >
              <option value="">Sélectionner un agent actif</option>
              {agents.map((ag) => (
                <option key={ag.id} value={ag.id}>
                  {`${ag.firstName || ''} ${ag.lastName || ''}`.trim() || ag.email} ({ag.serviceName || 'Sans service'})
                </option>
              ))}
            </select>
          ) : (
            <input
              id="agentSelectModal"
              type="number"
              className="input-field"
              placeholder="Identifiant de l'agent technique"
              value={agentId}
              onChange={(e) => setAgentId(e.target.value)}
              required
            />
          )}
          <span className="input-helper-text">
            L'utilisateur doit avoir le rôle AGENT et être actif dans le système.
          </span>
        </div>
      </form>
    </Modal>
  )
}

export default AssignAgentModal
