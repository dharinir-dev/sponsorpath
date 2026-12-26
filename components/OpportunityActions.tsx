'use client'

import { useEffect, useId, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  deleteOpportunity,
  setOpportunityStatus,
} from '@/app/sponsor/opportunities/actions'

type OpportunityActionsProps = {
  opportunityId: string
  opportunityTitle: string
  status: string
  applicationCount: number | null
}

export function OpportunityActions({
  opportunityId,
  opportunityTitle,
  status,
  applicationCount,
}: OpportunityActionsProps) {
  const router = useRouter()
  const titleId = useId()
  const descriptionId = useId()
  const cancelButtonRef = useRef<HTMLButtonElement>(null)

  const [deleteOpen, setDeleteOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const isOpen = status.toLowerCase() === 'open'

  useEffect(() => {
    if (!deleteOpen) return

    cancelButtonRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isPending) {
        setDeleteOpen(false)
        setError(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [deleteOpen, isPending])

  function handleToggleStatus() {
    setError(null)
    const nextStatus = isOpen ? 'closed' : 'open'
    startTransition(async () => {
      const result = await setOpportunityStatus(opportunityId, nextStatus)
      if (!result.success) {
        setError(result.error ?? 'Unable to update opportunity status.')
        return
      }
      router.refresh()
    })
  }

  function handleConfirmDelete() {
    setError(null)
    startTransition(async () => {
      const result = await deleteOpportunity(opportunityId)
      if (!result.success) {
        setError(result.error ?? 'Unable to delete opportunity.')
        return
      }
      setDeleteOpen(false)
      router.refresh()
    })
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleToggleStatus}
          disabled={isPending}
          className={`inline-flex items-center justify-center rounded-lg px-3.5 py-2 text-sm font-semibold transition focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
            isOpen
              ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus:ring-slate-400/20'
              : 'bg-teal-600 text-white hover:bg-teal-700 focus:ring-teal-500/30'
          }`}
        >
          {isOpen ? 'Close' : 'Reopen'}
        </button>

        <button
          type="button"
          onClick={() => {
            setError(null)
            setDeleteOpen(true)
          }}
          disabled={isPending}
          className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-white px-3.5 py-2 text-sm font-semibold text-red-700 transition hover:border-red-300 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500/20 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Delete
        </button>
      </div>

      {error && !deleteOpen && (
        <p
          role="alert"
          className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
        >
          {error}
        </p>
      )}

      {deleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
          onClick={() => {
            if (!isPending) {
              setDeleteOpen(false)
              setError(null)
            }
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h3
              id={titleId}
              className="text-lg font-bold tracking-tight text-slate-900"
            >
              Delete opportunity?
            </h3>

            <p
              id={descriptionId}
              className="mt-2 text-sm leading-6 text-slate-600"
            >
              Are you sure you want to delete{' '}
              <span className="font-semibold text-slate-900">
                {opportunityTitle}
              </span>
              ? This action cannot be undone.
            </p>

            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-5 text-amber-900">
              <p className="font-semibold">Warning about related records</p>
              <p className="mt-1">
                Deleting this opportunity may remove or unlink related
                applications and sponsorship offers depending on your database
                foreign-key rules.
                {applicationCount !== null && applicationCount > 0 ? (
                  <>
                    {' '}
                    This opportunity currently has{' '}
                    <span className="font-semibold">
                      {applicationCount}{' '}
                      {applicationCount === 1 ? 'application' : 'applications'}
                    </span>
                    . Consider closing it instead if you want to preserve
                    history.
                  </>
                ) : null}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                ref={cancelButtonRef}
                type="button"
                onClick={() => {
                  setDeleteOpen(false)
                  setError(null)
                }}
                disabled={isPending}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isPending}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500/30 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isPending ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
