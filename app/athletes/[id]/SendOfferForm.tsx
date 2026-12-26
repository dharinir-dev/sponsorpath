'use client'

import { useActionState, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ALLOWED_CURRENCIES,
  OFFER_MESSAGE_MAX_LENGTH,
  OFFER_TITLE_MAX_LENGTH,
} from '@/lib/validation'
import { sendSponsorshipOffer, type SendOfferActionState } from './actions'

const INITIAL_STATE: SendOfferActionState = {
  success: false,
  error: null,
  message: null,
}

type SponsorOpportunityOption = {
  id: string
  title: string
  status: string
}

type SendOfferFormProps = {
  athleteId: string
  opportunities: SponsorOpportunityOption[]
}

export function SendOfferForm({ athleteId, opportunities }: SendOfferFormProps) {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR')
  const [opportunityId, setOpportunityId] = useState('')
  const [message, setMessage] = useState('')

  const [state, formAction, isPending] = useActionState(
    sendSponsorshipOffer,
    INITIAL_STATE
  )

  useEffect(() => {
    if (state.success) {
      router.refresh()
    }
  }, [state.success, router])

  const remaining = OFFER_MESSAGE_MAX_LENGTH - message.length

  if (state.success) {
    return (
      <div
        role="status"
        className="space-y-4 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900"
      >
        <div>
          <p className="font-semibold">Offer sent</p>
          <p className="mt-1 text-teal-800">
            {state.message ?? 'Your sponsorship offer has been sent.'}
          </p>
        </div>
        <Link
          href="/offers"
          className="inline-flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          View Sent Offers
        </Link>
      </div>
    )
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="athleteId" value={athleteId} />

      <div>
        <label
          htmlFor="offer-title"
          className="mb-1.5 block text-sm font-medium text-slate-800"
        >
          Offer Title *
        </label>
        <input
          id="offer-title"
          name="title"
          type="text"
          required
          maxLength={OFFER_TITLE_MAX_LENGTH}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={isPending}
          placeholder="e.g. Annual Kit & Training Grant"
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:cursor-not-allowed disabled:bg-slate-50"
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2">
          <label
            htmlFor="offer-amount"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Amount *
          </label>
          <input
            id="offer-amount"
            name="amount"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            disabled={isPending}
            placeholder="e.g. 50000"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:cursor-not-allowed disabled:bg-slate-50"
          />
        </div>

        <div className="col-span-1">
          <label
            htmlFor="offer-currency"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Currency *
          </label>
          <select
            id="offer-currency"
            name="currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value === 'USD' ? 'USD' : 'INR')}
            disabled={isPending}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:cursor-not-allowed disabled:bg-slate-50"
          >
            {ALLOWED_CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </div>
      </div>

      {opportunities.length > 0 && (
        <div>
          <label
            htmlFor="offer-opportunity"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Link to Opportunity{' '}
            <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <select
            id="offer-opportunity"
            name="opportunityId"
            value={opportunityId}
            onChange={(e) => setOpportunityId(e.target.value)}
            disabled={isPending}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:cursor-not-allowed disabled:bg-slate-50"
          >
            <option value="">Direct offer (no linked opportunity)</option>
            {opportunities.map((opp) => (
              <option key={opp.id} value={opp.id}>
                {opp.title} ({opp.status === 'open' ? 'Open' : 'Closed'})
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <label
            htmlFor="offer-message"
            className="text-sm font-medium text-slate-800"
          >
            Message{' '}
            <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <span
            className={`text-xs ${
              remaining < 50 ? 'font-medium text-amber-700' : 'text-slate-500'
            }`}
            aria-live="polite"
          >
            {message.length}/{OFFER_MESSAGE_MAX_LENGTH}
          </span>
        </div>

        <textarea
          id="offer-message"
          name="message"
          rows={4}
          maxLength={OFFER_MESSAGE_MAX_LENGTH}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          disabled={isPending}
          placeholder="Outline what your sponsorship includes, deliverables, or next steps."
          aria-describedby="offer-message-hint"
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-6 text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:cursor-not-allowed disabled:bg-slate-50"
        />

        <p id="offer-message-hint" className="mt-1.5 text-xs text-slate-500">
          Up to {OFFER_MESSAGE_MAX_LENGTH} characters.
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
        {isPending ? 'Sending Offer...' : 'Send Sponsorship Offer'}
      </button>
    </form>
  )
}
