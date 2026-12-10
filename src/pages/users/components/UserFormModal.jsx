import React, { useEffect, useState } from 'react'
import { AlertCircle } from 'lucide-react'
import Modal from '../../../components/common/Modal'
import Button from '../../../components/common/Button'
import Input from '../../../components/common/Input'
import userService from '../../../services/userService'

const ROLE_OPTIONS = [
  { value: 'EMPLOYEE', label: 'Employé' },
  { value: 'AGENT', label: 'Agent technique' },
  { value: 'MANAGER', label: 'Manager' },
  { value: 'ADMIN', label: 'Administrateur' }
]

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const buildFormState = (user) => ({
  firstName: user?.firstName || '',
  lastName: user?.lastName || '',
  email: user?.email || '',
  password: '',
  role: user?.role || 'EMPLOYEE',
  serviceId: user?.serviceId != null ? String(user.serviceId) : '',
  active: user ? user.active !== false : true
})

export const UserFormModal = ({
  isOpen,
  onClose,
  onSuccess,
  user = null,
  services = []
}) => {
  const isEditing = Boolean(user)
  const [form, setForm] = useState(() => buildFormState(user))
  const [fieldErrors, setFieldErrors] = useState({})
  const [globalError, setGlobalError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setForm(buildFormState(user))
      setFieldErrors({})
      setGlobalError('')
    }
  }, [isOpen, user])

  const updateField = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }))
    if (fieldErrors[key]) {
      setFieldErrors((current) => ({ ...current, [key]: '' }))
    }
  }

  const validate = () => {
    const errors = {}

    if (!form.firstName.trim()) errors.firstName = 'Le prénom est obligatoire'
    if (!form.lastName.trim()) errors.lastName = 'Le nom est obligatoire'

    if (!form.email.trim()) {
      errors.email = "L'adresse email est obligatoire"
    } else if (!EMAIL_PATTERN.test(form.email.trim())) {
      errors.email = "Le format de l'adresse email est invalide"
    }

    if (!isEditing && !form.password) {
      errors.password = 'Le mot de passe est obligatoire à la création'
    } else if (form.password && form.password.length < 8) {
      errors.password = 'Le mot de passe doit contenir au moins 8 caractères'
    }

    if (!form.role) errors.role = 'Le rôle est obligatoire'

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setGlobalError('')

    if (!validate()) return

    const payload = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      role: form.role,
      serviceId: form.serviceId ? Number(form.serviceId) : null,
      active: form.active
    }

    if (form.password) {
      payload.password = form.password
    }

    setSubmitting(true)
    try {
      const saved = isEditing
        ? await userService.updateUser(user.id, payload)
        : await userService.createUser(payload)

      onSuccess(saved, isEditing)
      onClose()
    } catch (error) {
      setGlobalError(error.message || "Impossible d'enregistrer l'utilisateur")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Modifier un utilisateur' : 'Nouvel utilisateur'}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Annuler
          </Button>
          <Button variant="primary" onClick={handleSubmit} loading={submitting}>
            {isEditing ? 'Enregistrer les modifications' : "Créer l'utilisateur"}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate>
        {globalError && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px 14px',
              backgroundColor: 'var(--color-danger-bg)',
              border: '1px solid var(--color-danger-border)',
              borderRadius: 'var(--radius-md)',
              color: 'var(--color-danger)',
              fontSize: 'var(--font-size-sm)',
              marginBottom: '16px'
            }}
          >
            <AlertCircle size={18} />
            <span>{globalError}</span>
          </div>
        )}

        <div className="user-form-grid">
          <Input
            label="Prénom"
            name="firstName"
            value={form.firstName}
            onChange={(e) => updateField('firstName', e.target.value)}
            placeholder="Ex : Camille"
            error={fieldErrors.firstName}
            required
            disabled={submitting}
          />

          <Input
            label="Nom"
            name="lastName"
            value={form.lastName}
            onChange={(e) => updateField('lastName', e.target.value)}
            placeholder="Ex : Martin"
            error={fieldErrors.lastName}
            required
            disabled={submitting}
          />
        </div>

        <Input
          label="Adresse email"
          name="email"
          type="email"
          value={form.email}
          onChange={(e) => updateField('email', e.target.value)}
          placeholder="prenom.nom@smartflow.com"
          error={fieldErrors.email}
          required
          disabled={submitting}
        />

        <Input
          label="Mot de passe"
          name="password"
          type="password"
          value={form.password}
          onChange={(e) => updateField('password', e.target.value)}
          placeholder={isEditing ? 'Laisser vide pour conserver' : 'Au moins 8 caractères'}
          error={fieldErrors.password}
          helperText={isEditing ? 'Laisser vide pour conserver le mot de passe actuel.' : undefined}
          required={!isEditing}
          disabled={submitting}
        />

        <div className="user-form-grid">
          <div className="input-group">
            <label className="input-label" htmlFor="userRole">
              Rôle <span className="input-required">*</span>
            </label>
            <select
              id="userRole"
              className={`filter-select ${fieldErrors.role ? 'input-error' : ''}`}
              value={form.role}
              onChange={(e) => updateField('role', e.target.value)}
              disabled={submitting}
            >
              {ROLE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {fieldErrors.role && <span className="input-error-text">{fieldErrors.role}</span>}
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="userService">
              Service / Pôle
            </label>
            <select
              id="userService"
              className="filter-select"
              value={form.serviceId}
              onChange={(e) => updateField('serviceId', e.target.value)}
              disabled={submitting}
            >
              <option value="">Aucun service</option>
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
            <span className="input-helper-text">Facultatif selon le rôle attribué.</span>
          </div>
        </div>

        <label className="user-form-checkbox" htmlFor="userActive">
          <input
            id="userActive"
            type="checkbox"
            checked={form.active}
            onChange={(e) => updateField('active', e.target.checked)}
            disabled={submitting}
          />
          <span>Compte actif (autorisé à se connecter)</span>
        </label>
      </form>
    </Modal>
  )
}

export default UserFormModal
