import { describe, expect, it } from 'vitest'
import {
  getNotificationTargetPath,
  getNotificationTypeConfig,
  notificationTypeConfig
} from './notificationFormatters'

describe('notificationFormatters', () => {
  it('returns the configured label for a known notification type', () => {
    expect(getNotificationTypeConfig('CHARTER_VALIDATED')).toEqual(
      notificationTypeConfig.CHARTER_VALIDATED
    )
  })

  it('returns a neutral fallback for an unknown notification type', () => {
    expect(getNotificationTypeConfig('UNKNOWN_TYPE')).toEqual({
      label: 'Notification',
      variant: 'neutral',
      icon: 'bell'
    })
  })

  it('opens the most specific related resource when several references exist', () => {
    expect(
      getNotificationTargetPath({
        type: 'CHARTER_VALIDATED',
        incidentId: 12,
        interventionId: 8,
        charterId: 4
      })
    ).toBe('/charters/4')
  })

  it('falls back to intervention then charter routes', () => {
    expect(getNotificationTargetPath({ type: 'INTERVENTION_CREATED', interventionId: 8, charterId: 4 }))
      .toBe('/interventions/8')
    expect(getNotificationTargetPath({ charterId: 4 })).toBe('/charters/4')
  })

  it('returns null when the notification has no target', () => {
    expect(getNotificationTargetPath({ type: 'SYSTEM_ALERT' })).toBeNull()
    expect(getNotificationTargetPath(null)).toBeNull()
  })
})
