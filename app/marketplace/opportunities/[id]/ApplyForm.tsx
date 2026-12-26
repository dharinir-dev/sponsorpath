'use client'

import { useActionState, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { APPLICATION_MESSAGE_MAX_LENGTH } from '@/lib/validation'
import { applyToOpportunity, type ApplyActionState } from './actions'

const INITIAL_STATE: ApplyActionState = {
  success: false,
  error: null,
  message: null,
}

type ApplyFormProps = {
  opportunityId: string
}

export function ApplyForm({ opportunityId }: ApplyFormProps) {
  const router = useRouter()
  const [message, setMessage] = useState('')
  const [state, formAction, isPending] = useActionState(
    applyToOpportunity,
    INITIAL_STATE
  )

  useEffect(() => {
    if (state.success) {
      router.refresh()
    }
  }, [state.success, router])

  const remaining = APPLICATION_MESSAGE_MAX_LENGTH - message.length

  if (state.success) {
    return (
      <div
        role="status"
        className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900"
      >
        <p className="font-semibold">Application submitted</p>
        <p className="mt-1 text-teal-800">
          {state.message ?? 'Your application has been submitted successfully.'}
        </p>
      </div>
    )
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="opportunityId" value={opportunityId} />

      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <label
            htmlFor="application-message"
            className="text-sm font-medium text-slate-800"
          >
            Application Message{' '}
            <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <span
            className={`text-xs ${
              remaining < 50 ? 'font-medium text-amber-700' : 'text-slate-500'
            }`}
            aria-live="polite"
          >
            {message.length}/{APPLICATION_MESSAGE_MAX_LENGTH}
          </span>
        </div>

        <textarea
          id="application-message"
          name="message"
          rows={5}
          maxLength={APPLICATION_MESSAGE_MAX_LENGTH}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          disabled={isPending}
          placeholder="Introduce yourself, highlight your sporting achievements, and share why you are a strong fit for this sponsorship."
          aria-describedby="application-message-hint"
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-6 text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:cursor-not-allowed disabled:bg-slate-50"
        />

        <p
          id="application-message-hint"
          className="mt-1.5 text-xs text-slate-500"
        >
          Keep it concise and relevant (up to {APPLICATION_MESSAGE_MAX_LENGTH}{' '}
          characters).
        </p>
      </div>

      {state.error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          {state.error}
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500/30 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? 'Submitting Application...' : 'Submit Application'}
      </button>
    </form>
  )
}
