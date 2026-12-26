'use client'

import { useEffect, useId, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  reviewApplication,
  type ApplicationDecision,
} from '@/app/sponsor/applications/actions'

type ApplicationReviewButtonsProps = {
  applicationId: string
  athleteName: string
  opportunityTitle: string
}

export function ApplicationReviewButtons({
  applicationId,
  athleteName,
  opportunityTitle,
}: ApplicationReviewButtonsProps) {
  const router = useRouter()
  const titleId = useId()
  const descriptionId = useId()
  const cancelButtonRef = useRef<HTMLButtonElement>(null)

  const [pendingDecision, setPendingDecision] =
    useState<ApplicationDecision | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    if (!pendingDecision) return

    cancelButtonRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isPending) {
        setPendingDecision(null)
        setError(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [pendingDecision, isPending])

  function openDialog(decision: ApplicationDecision) {
    setError(null)
    setPendingDecision(decision)
  }

  function handleClose() {
    if (isPending) return
    setPendingDecision(null)
    setError(null)
  }

  function handleConfirm() {
    if (!pendingDecision) return
    setError(null)
    startTransition(async () => {
      const result = await reviewApplication(applicationId, pendingDecision)
      if (!result.success) {
        setError(result.error ?? 'Unable to update this application.')
        return
      }
      setPendingDecision(null)
      router.refresh()
    })
  }

  const isAccept = pendingDecision === 'accepted'

  return (
    <>
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => openDialog('accepted')}
          className="inline-flex items-center justify-center rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
        >
          Accept
        </button>
        <button
          type="button"
          onClick={() => openDialog('rejected')}
          className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:border-red-300 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500/20"
        >
          Reject
        </button>
      </div>

      {pendingDecision && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
          onClick={handleClose}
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
              {isAccept ? 'Accept application?' : 'Reject application?'}
            </h3>

            <p
              id={descriptionId}
              className="mt-2 text-sm leading-6 text-slate-600"
            >
              Are you sure you want to{' '}
              <span className="font-semibold text-slate-900">
                {isAccept ? 'accept' : 'reject'}
              </span>{' '}
              the application from{' '}
              <span className="font-semibold text-slate-900">{athleteName}</span>{' '}
              for{' '}
              <span className="font-semibold text-slate-900">
                {opportunityTitle}
              </span>
              ? This decision cannot be undone from your account once submitted.
            </p>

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
                onClick={handleClose}
                disabled={isPending}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={isPending}
                className={`rounded-lg px-4 py-2 text-sm font-semibold text-white transition focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
                  isAccept
                    ? 'bg-teal-600 hover:bg-teal-700 focus:ring-teal-500/30'
                    : 'bg-red-600 hover:bg-red-700 focus:ring-red-500/30'
                }`}
              >
                {isPending
                  ? isAccept
                    ? 'Accepting...'
                    : 'Rejecting...'
                  : isAccept
                    ? 'Confirm Accept'
                    : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
