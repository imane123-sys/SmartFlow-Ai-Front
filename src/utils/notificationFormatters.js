export const notificationTypeConfig = {
  INCIDENT_CREATED: { label: 'Incident créé', variant: 'info', icon: 'alert' },
  INCIDENT_ASSIGNED: { label: 'Incident affecté', variant: 'info', icon: 'user' },
  INCIDENT_STATUS_CHANGED: { label: 'Statut incident', variant: 'primary', icon: 'refresh' },
  INCIDENT_PRIORITY_CHANGED: { label: 'Priorité incident', variant: 'warning', icon: 'alert' },
  CHARTER_CREATED: { label: 'Charte créée', variant: 'info', icon: 'charter' },
  CHARTER_UPDATED: { label: 'Charte mise à jour', variant: 'primary', icon: 'charter' },
  CHARTER_SUBMITTED: { label: 'Charte à valider', variant: 'warning', icon: 'charter' },
  CHARTER_VALIDATED: { label: 'Charte validée', variant: 'success', icon: 'success' },
  CHARTER_REJECTED: { label: 'Charte refusée', variant: 'danger', icon: 'danger' },
  INTERVENTION_CREATED: { label: 'Intervention créée', variant: 'info', icon: 'intervention' },
  INTERVENTION_ASSIGNED: { label: 'Intervention affectée', variant: 'info', icon: 'user' },
  INTERVENTION_STARTED: { label: 'Intervention démarrée', variant: 'primary', icon: 'intervention' },
  INTERVENTION_BLOCKED: { label: 'Intervention bloquée', variant: 'danger', icon: 'alert' },
  INTERVENTION_COMPLETED: { label: 'Intervention terminée', variant: 'success', icon: 'success' },
  INTERVENTION_CANCELLED: { label: 'Intervention annulée', variant: 'danger', icon: 'danger' },
  SYSTEM_ALERT: { label: 'Alerte système', variant: 'neutral', icon: 'bell' }
}

export const getNotificationTypeConfig = (type) => {
  return notificationTypeConfig[type] || {
    label: 'Notification',
    variant: 'neutral',
    icon: 'bell'
  }
}

export const getNotificationTargetPath = (notification) => {
  if (!notification) return null
  if (notification.type?.startsWith('CHARTER_') && notification.charterId) {
    return `/charters/${notification.charterId}`
  }
  if (notification.type?.startsWith('INTERVENTION_') && notification.interventionId) {
    return `/interventions/${notification.interventionId}`
  }
  if (notification.type?.startsWith('INCIDENT_') && notification.incidentId) {
    return `/incidents/${notification.incidentId}`
  }
  if (notification.charterId) return `/charters/${notification.charterId}`
  if (notification.interventionId) return `/interventions/${notification.interventionId}`
  if (notification.incidentId) return `/incidents/${notification.incidentId}`
  return null
}
