import type { SupabaseClient } from '@supabase/supabase-js'
import type {
  NotificationRow,
  NotificationType,
  UserRole,
} from './types'
import { isValidUuid } from './validation'

export const ALLOWED_NOTIFICATION_TYPES: readonly NotificationType[] = [
  'application_received',
  'application_accepted',
  'application_rejected',
  'offer_received',
  'offer_accepted',
  'offer_rejected',
]

export const RECENT_NOTIFICATIONS_LIMIT = 15

const MISSING_SCHEMA_CODES = new Set(['42P01', '42883', 'PGRST202', 'PGRST205'])

export function isMissingNotificationSchemaError(
  error: { code?: string | null; message?: string | null } | null | undefined
): boolean {
  if (!error) return false
  if (error.code && MISSING_SCHEMA_CODES.has(error.code)) {
    return true
  }
  const message = (error.message ?? '').toLowerCase()
  return (
    message.includes('notifications') &&
    (message.includes('does not exist') || message.includes('schema cache'))
  ) || (
    message.includes('create_event_notification') &&
    (message.includes('does not exist') || message.includes('schema cache'))
  )
}

/**
 * Triggers server-verified notification creation via the `create_event_notification`
 * SECURITY DEFINER RPC. Never throws and never breaks the caller's primary action.
 */
export async function createEventNotification(
  supabase: SupabaseClient,
  type: NotificationType,
  entityId: string
): Promise<{ created: boolean; skipped?: boolean; error?: string }> {
  if (!isValidUuid(entityId)) {
    return { created: false, error: 'Invalid entity identifier for notification.' }
  }

  try {
    const { data, error } = await supabase.rpc('create_event_notification', {
      p_type: type,
      p_entity_id: entityId.trim(),
    })

    if (error) {
      if (isMissingNotificationSchemaError(error)) {
        // Migration has not been applied yet; keep primary workflow unaffected.
        return { created: false, skipped: true }
      }
      // Deduplication conflict or non-matching status — treat safely without throwing.
      console.error('Notification creation error:', error.code, error.message)
      return { created: false, error: error.message }
    }

    return { created: Boolean(data) }
  } catch (err) {
    console.error('Unexpected notification creation failure:', err)
    return { created: false, error: 'Unexpected notification error.' }
  }
}

/**
 * Maps a notification to a valid, role-appropriate in-app destination.
 * Never links to another role's private routes.
 */
export function getNotificationHref(
  notification: Pick<NotificationRow, 'type' | 'entity_type' | 'entity_id'>,
  role: UserRole | string | null
): string {
  const safeEntityId = isValidUuid(notification.entity_id)
    ? notification.entity_id.trim()
    : null

  if (role === 'athlete') {
    switch (notification.type) {
      case 'offer_received':
        return '/athlete/offers'
      case 'application_accepted':
      case 'application_rejected':
        return '/applications'
      default:
        if (notification.entity_type === 'opportunity' && safeEntityId) {
          return `/marketplace/opportunities/${safeEntityId}`
        }
        if (notification.entity_type === 'offer') {
          return '/athlete/offers'
        }
        if (notification.entity_type === 'application') {
          return '/applications'
        }
        return '/dashboard'
    }
  }

  if (role === 'sponsor') {
    switch (notification.type) {
      case 'application_received':
        return '/sponsor/applications'
      case 'offer_accepted':
      case 'offer_rejected':
        return '/offers'
      default:
        if (notification.entity_type === 'opportunity' && safeEntityId) {
          return `/sponsor/opportunities/${safeEntityId}/edit`
        }
        if (notification.entity_type === 'offer') {
          return '/offers'
        }
        if (notification.entity_type === 'application') {
          return '/sponsor/applications'
        }
        return '/dashboard'
    }
  }

  return '/dashboard'
}

export function getNotificationTypeLabel(type: string): string {
  switch (type) {
    case 'application_received':
      return 'Application'
    case 'application_accepted':
      return 'Accepted'
    case 'application_rejected':
      return 'Rejected'
    case 'offer_received':
      return 'Offer'
    case 'offer_accepted':
      return 'Accepted'
    case 'offer_rejected':
      return 'Rejected'
    default:
      return 'Update'
  }
}

export function getNotificationBadgeClasses(type: string): string {
  switch (type) {
    case 'application_accepted':
    case 'offer_accepted':
      return 'bg-teal-50 text-teal-800 ring-teal-200'
    case 'application_rejected':
    case 'offer_rejected':
      return 'bg-red-50 text-red-700 ring-red-200'
    case 'offer_received':
    case 'application_received':
      return 'bg-amber-50 text-amber-800 ring-amber-200'
    default:
      return 'bg-slate-100 text-slate-700 ring-slate-200'
  }
}
