'use server'

import { createClient } from '@/lib/supabase/server'
import {
  RECENT_NOTIFICATIONS_LIMIT,
  isMissingNotificationSchemaError,
} from '@/lib/notifications'
import { isValidUuid } from '@/lib/validation'
import type { NotificationRow } from '@/lib/types'

export type NotificationsFetchResult = {
  available: boolean
  notifications: NotificationRow[]
  unreadCount: number
  error: string | null
}

export type NotificationMutationResult = {
  success: boolean
  error: string | null
}

export async function getNotificationsFeed(): Promise<NotificationsFetchResult> {
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return {
      available: false,
      notifications: [],
      unreadCount: 0,
      error: 'Please log in to view notifications.',
    }
  }

  const [listRes, unreadRes] = await Promise.all([
    supabase
      .from('notifications')
      .select(
        'id, recipient_id, type, title, message, entity_type, entity_id, is_read, read_at, created_at'
      )
      .eq('recipient_id', user.id)
      .order('created_at', { ascending: false })
      .limit(RECENT_NOTIFICATIONS_LIMIT)
      .returns<NotificationRow[]>(),
    supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('recipient_id', user.id)
      .eq('is_read', false),
  ])

  const queryError = listRes.error || unreadRes.error

  if (queryError) {
    if (isMissingNotificationSchemaError(queryError)) {
      return {
        available: false,
        notifications: [],
        unreadCount: 0,
        error: null,
      }
    }

    console.error('Notifications fetch error:', queryError.code, queryError.message)
    return {
      available: true,
      notifications: [],
      unreadCount: 0,
      error: 'Unable to load notifications right now.',
    }
  }

  return {
    available: true,
    notifications: listRes.data ?? [],
    unreadCount: unreadRes.count ?? 0,
    error: null,
  }
}

export async function getUnreadNotificationCount(): Promise<{
  available: boolean
  unreadCount: number
}> {
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return { available: false, unreadCount: 0 }
  }

  const { count, error } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('recipient_id', user.id)
    .eq('is_read', false)

  if (error) {
    if (!isMissingNotificationSchemaError(error)) {
      console.error('Unread count error:', error.code, error.message)
    }
    return { available: false, unreadCount: 0 }
  }

  return { available: true, unreadCount: count ?? 0 }
}

export async function markNotificationAsRead(
  notificationId: string
): Promise<NotificationMutationResult> {
  if (!isValidUuid(notificationId)) {
    return { success: false, error: 'Invalid notification identifier.' }
  }
  const normalizedId = notificationId.trim()

  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return { success: false, error: 'Please log in to update notifications.' }
  }

  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('id', normalizedId)
    .eq('recipient_id', user.id)
    .eq('is_read', false)

  if (error) {
    if (isMissingNotificationSchemaError(error)) {
      return { success: false, error: 'Notifications are not configured yet.' }
    }
    console.error('Mark notification read error:', error.code, error.message)
    return {
      success: false,
      error: 'Unable to update this notification right now.',
    }
  }

  return { success: true, error: null }
}

export async function markAllNotificationsAsRead(): Promise<NotificationMutationResult> {
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return { success: false, error: 'Please log in to update notifications.' }
  }

  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('recipient_id', user.id)
    .eq('is_read', false)

  if (error) {
    if (isMissingNotificationSchemaError(error)) {
      return { success: false, error: 'Notifications are not configured yet.' }
    }
    console.error('Mark all notifications read error:', error.code, error.message)
    return {
      success: false,
      error: 'Unable to mark notifications as read right now.',
    }
  }

  return { success: true, error: null }
}
