'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  getNotificationsFeed,
  getUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '@/app/notifications/actions'
import {
  getNotificationBadgeClasses,
  getNotificationHref,
  getNotificationTypeLabel,
} from '@/lib/notifications'
import type { NotificationRow, UserRole } from '@/lib/types'

type NotificationCenterProps = {
  role: UserRole | string | null
}

function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return 'Recently'

  const diffMs = Date.now() - date.getTime()
  const diffSeconds = Math.floor(diffMs / 1000)

  if (diffSeconds < 60) return 'Just now'
  const diffMinutes = Math.floor(diffSeconds / 60)
  if (diffMinutes < 60) return `${diffMinutes}m ago`
  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 7) return `${diffDays}d ago`

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function NotificationCenter({ role }: NotificationCenterProps) {
  const pathname = usePathname()
  const containerRef = useRef<HTMLDivElement>(null)

  const [open, setOpen] = useState(false)
  const [available, setAvailable] = useState(true)
  const [notifications, setNotifications] = useState<NotificationRow[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [hasLoadedFeed, setHasLoadedFeed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [markingAll, setMarkingAll] = useState(false)
  const [markingId, setMarkingId] = useState<string | null>(null)

  const refreshUnreadCount = useCallback(async () => {
    const result = await getUnreadNotificationCount()
    setAvailable(result.available)
    if (result.available) {
      setUnreadCount(result.unreadCount)
    } else {
      setUnreadCount(0)
    }
  }, [])

  const loadFeed = useCallback(async () => {
    setLoading(true)
    setError(null)
    const result = await getNotificationsFeed()
    setAvailable(result.available)
    setNotifications(result.notifications)
    setUnreadCount(result.unreadCount)
    setError(result.error)
    setHasLoadedFeed(true)
    setLoading(false)
  }, [])

  // Refresh badge count on mount and route navigation.
  useEffect(() => {
    let active = true
    ;(async () => {
      const result = await getUnreadNotificationCount()
      if (!active) return
      setAvailable(result.available)
      setUnreadCount(result.available ? result.unreadCount : 0)
    })()

    return () => {
      active = false
    }
  }, [pathname])

  // Close popover on Escape or outside click.
  useEffect(() => {
    if (!open) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [open])

  function handleToggle() {
    const nextOpen = !open
    setOpen(nextOpen)
    if (nextOpen) {
      void loadFeed()
    }
  }

  async function handleMarkAsRead(notificationId: string) {
    setMarkingId(notificationId)
    setError(null)

    const result = await markNotificationAsRead(notificationId)
    if (!result.success) {
      setError(result.error ?? 'Unable to mark notification as read.')
      setMarkingId(null)
      return
    }

    setNotifications((prev) =>
      prev.map((item) =>
        item.id === notificationId
          ? { ...item, is_read: true, read_at: new Date().toISOString() }
          : item
      )
    )
    setUnreadCount((prev) => Math.max(0, prev - 1))
    setMarkingId(null)
  }

  async function handleMarkAllAsRead() {
    if (unreadCount === 0 || markingAll) return
    setMarkingAll(true)
    setError(null)

    const result = await markAllNotificationsAsRead()
    if (!result.success) {
      setError(result.error ?? 'Unable to mark all notifications as read.')
      setMarkingAll(false)
      return
    }

    const nowIso = new Date().toISOString()
    setNotifications((prev) =>
      prev.map((item) =>
        item.is_read ? item : { ...item, is_read: true, read_at: nowIso }
      )
    )
    setUnreadCount(0)
    setMarkingAll(false)
  }

  function handleNotificationNavigate(notification: NotificationRow) {
    if (!notification.is_read) {
      // Optimistically update local state and persist read status.
      setNotifications((prev) =>
        prev.map((item) =>
          item.id === notification.id
            ? { ...item, is_read: true, read_at: new Date().toISOString() }
            : item
        )
      )
      setUnreadCount((prev) => Math.max(0, prev - 1))
      void markNotificationAsRead(notification.id).then((res) => {
        if (!res.success) {
          void refreshUnreadCount()
        }
      })
    }
    setOpen(false)
  }

  const badgeText = unreadCount > 99 ? '99+' : String(unreadCount)

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls="notification-center-panel"
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : 'Notifications'
        }
        className={`relative inline-flex h-9 w-9 items-center justify-center rounded-lg border transition focus:outline-none focus:ring-2 focus:ring-teal-500/30 ${
          open
            ? 'border-teal-300 bg-teal-50 text-teal-800'
            : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50'
        }`}
      >
        <svg
          className="h-4.5 w-4.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>

        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-1.5 -top-1.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-teal-600 px-1 py-0.5 text-[10px] font-bold leading-none text-white ring-2 ring-white"
          >
            {badgeText}
          </span>
        )}
      </button>

      {open && (
        <div
          id="notification-center-panel"
          role="region"
          aria-label="Notification center"
          className="fixed inset-x-4 top-[68px] z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                Notifications
              </h2>
              {unreadCount > 0 && (
                <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-800 ring-1 ring-inset ring-teal-200">
                  {badgeText} unread
                </span>
              )}
            </div>

            {available && unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllAsRead}
                disabled={markingAll || loading}
                className="text-xs font-semibold text-teal-700 transition hover:text-teal-800 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                {markingAll ? 'Updating...' : 'Mark all read'}
              </button>
            )}
          </div>

          <div className="max-h-[26rem] overflow-y-auto">
            {loading && !hasLoadedFeed ? (
              <div
                aria-busy="true"
                aria-label="Loading notifications"
                className="space-y-3 p-4"
              >
                {[0, 1, 2].map((index) => (
                  <div key={index} className="animate-pulse space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="h-4 w-24 rounded bg-slate-200" />
                      <div className="h-3 w-12 rounded bg-slate-200" />
                    </div>
                    <div className="h-3.5 w-full rounded bg-slate-100" />
                    <div className="h-3.5 w-2/3 rounded bg-slate-100" />
                  </div>
                ))}
              </div>
            ) : !available ? (
              <div className="px-5 py-8 text-center">
                <p className="text-sm font-semibold text-slate-900">
                  Notifications not enabled yet
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Apply the Phase 7 notifications database migration in Supabase
                  to start receiving real-time updates here.
                </p>
              </div>
            ) : error ? (
              <div className="p-4">
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-700"
                >
                  <p>{error}</p>
                  <button
                    type="button"
                    onClick={() => void loadFeed()}
                    className="mt-2 font-semibold underline hover:text-red-800"
                  >
                    Try again
                  </button>
                </div>
              </div>
            ) : notifications.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-900">
                  All caught up
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  New application and sponsorship offer updates will appear here.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {notifications.map((notification) => {
                  const href = getNotificationHref(notification, role)
                  const typeLabel = getNotificationTypeLabel(notification.type)
                  const badgeClasses = getNotificationBadgeClasses(
                    notification.type
                  )
                  const isBusy = markingId === notification.id

                  return (
                    <li
                      key={notification.id}
                      className={`px-4 py-3.5 transition ${
                        notification.is_read
                          ? 'bg-white hover:bg-slate-50'
                          : 'bg-teal-50/40 hover:bg-teal-50/70'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                            notification.is_read
                              ? 'bg-transparent'
                              : 'bg-teal-600'
                          }`}
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${badgeClasses}`}
                            >
                              {typeLabel}
                            </span>
                            <span className="shrink-0 text-[11px] text-slate-500">
                              {formatRelativeTime(notification.created_at)}
                            </span>
                          </div>

                          <Link
                            href={href}
                            onClick={() =>
                              handleNotificationNavigate(notification)
                            }
                            className="mt-1.5 block rounded focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                          >
                            <p className="text-sm font-semibold text-slate-900 hover:text-teal-700">
                              {notification.title}
                            </p>
                            <p className="mt-0.5 text-xs leading-5 text-slate-600">
                              {notification.message}
                            </p>
                          </Link>

                          {!notification.is_read && (
                            <div className="mt-2 flex items-center justify-end">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleMarkAsRead(notification.id)
                                }
                                disabled={isBusy || markingAll}
                                className="text-[11px] font-semibold text-teal-700 transition hover:text-teal-800 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {isBusy ? 'Saving...' : 'Mark as read'}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-4 py-2.5 text-xs text-slate-500">
            <span>
              {loading && hasLoadedFeed
                ? 'Refreshing...'
                : 'Showing recent updates'}
            </span>
            <Link
              href={role === 'sponsor' ? '/sponsor/applications' : '/applications'}
              onClick={() => setOpen(false)}
              className="font-semibold text-slate-700 transition hover:text-teal-700"
            >
              View activity
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
