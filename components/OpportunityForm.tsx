'use client'

import { useActionState, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ALLOWED_CURRENCIES,
  OPPORTUNITY_DESCRIPTION_MAX_LENGTH,
  OPPORTUNITY_LOCATION_MAX_LENGTH,
  OPPORTUNITY_REQUIREMENTS_MAX_LENGTH,
  OPPORTUNITY_SPORT_MAX_LENGTH,
  OPPORTUNITY_TITLE_MAX_LENGTH,
} from '@/lib/validation'
import {
  createOpportunity,
  updateOpportunity,
  type OpportunityFormState,
} from '@/app/sponsor/opportunities/actions'

const INITIAL_STATE: OpportunityFormState = {
  success: false,
  error: null,
  message: null,
}

type OpportunityInitialValues = {
  id?: string
  title: string
  description: string
  sport: string
  location: string
  budget_min: string
  budget_max: string
  currency: 'INR' | 'USD'
  requirements: string
}

type OpportunityFormProps = {
  mode: 'create' | 'edit'
  initialValues?: OpportunityInitialValues
}

export function OpportunityForm({ mode, initialValues }: OpportunityFormProps) {
  const router = useRouter()
  const isEdit = mode === 'edit'

  const [title, setTitle] = useState(initialValues?.title ?? '')
  const [sport, setSport] = useState(initialValues?.sport ?? '')
  const [location, setLocation] = useState(initialValues?.location ?? '')
  const [description, setDescription] = useState(
    initialValues?.description ?? ''
  )
  const [budgetMin, setBudgetMin] = useState(initialValues?.budget_min ?? '')
  const [budgetMax, setBudgetMax] = useState(initialValues?.budget_max ?? '')
  const [currency, setCurrency] = useState<'INR' | 'USD'>(
    initialValues?.currency ?? 'INR'
  )
  const [requirements, setRequirements] = useState(
    initialValues?.requirements ?? ''
  )

  const [state, formAction, isPending] = useActionState(
    isEdit ? updateOpportunity : createOpportunity,
    INITIAL_STATE
  )

  useEffect(() => {
    if (isEdit && state.success) {
      router.refresh()
    }
  }, [isEdit, state.success, router])

  return (
    <form action={formAction} className="space-y-6">
      {isEdit && initialValues?.id && (
        <input type="hidden" name="opportunityId" value={initialValues.id} />
      )}

      <div>
        <label
          htmlFor="opportunity-title"
          className="mb-1.5 block text-sm font-medium text-slate-800"
        >
          Opportunity Title *
        </label>
        <input
          id="opportunity-title"
          name="title"
          type="text"
          required
          maxLength={OPPORTUNITY_TITLE_MAX_LENGTH}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={isPending}
          placeholder="e.g. State Athletics Equipment Sponsorship"
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:cursor-not-allowed disabled:bg-slate-50"
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label
            htmlFor="opportunity-sport"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Sport *
          </label>
          <input
            id="opportunity-sport"
            name="sport"
            type="text"
            required
            maxLength={OPPORTUNITY_SPORT_MAX_LENGTH}
            value={sport}
            onChange={(e) => setSport(e.target.value)}
            disabled={isPending}
            placeholder="e.g. Badminton, Cricket, Athletics"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:cursor-not-allowed disabled:bg-slate-50"
          />
        </div>

        <div>
          <label
            htmlFor="opportunity-location"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Location{' '}
            <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <input
            id="opportunity-location"
            name="location"
            type="text"
            maxLength={OPPORTUNITY_LOCATION_MAX_LENGTH}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            disabled={isPending}
            placeholder="e.g. Bengaluru, Mumbai, or Pan-India"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:cursor-not-allowed disabled:bg-slate-50"
          />
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-3">
        <div>
          <label
            htmlFor="opportunity-budget-min"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Min Budget{' '}
            <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <input
            id="opportunity-budget-min"
            name="budget_min"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={budgetMin}
            onChange={(e) => setBudgetMin(e.target.value)}
            disabled={isPending}
            placeholder="e.g. 25000"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:cursor-not-allowed disabled:bg-slate-50"
          />
        </div>

        <div>
          <label
            htmlFor="opportunity-budget-max"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Max Budget{' '}
            <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <input
            id="opportunity-budget-max"
            name="budget_max"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={budgetMax}
            onChange={(e) => setBudgetMax(e.target.value)}
            disabled={isPending}
            placeholder="e.g. 75000"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:cursor-not-allowed disabled:bg-slate-50"
          />
        </div>

        <div>
          <label
            htmlFor="opportunity-currency"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Currency *
          </label>
          <select
            id="opportunity-currency"
            name="currency"
            value={currency}
            onChange={(e) =>
              setCurrency(e.target.value === 'USD' ? 'USD' : 'INR')
            }
            disabled={isPending}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:cursor-not-allowed disabled:bg-slate-50"
          >
            {ALLOWED_CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <label
            htmlFor="opportunity-description"
            className="text-sm font-medium text-slate-800"
          >
            Description *
          </label>
          <span className="text-xs text-slate-500">
            {description.length}/{OPPORTUNITY_DESCRIPTION_MAX_LENGTH}
          </span>
        </div>
        <textarea
          id="opportunity-description"
          name="description"
          required
          rows={5}
          maxLength={OPPORTUNITY_DESCRIPTION_MAX_LENGTH}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={isPending}
          placeholder="Describe the sponsorship support, expected partnership, and ideal athlete profile..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-6 text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:cursor-not-allowed disabled:bg-slate-50"
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <label
            htmlFor="opportunity-requirements"
            className="text-sm font-medium text-slate-800"
          >
            Requirements{' '}
            <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <span className="text-xs text-slate-500">
            {requirements.length}/{OPPORTUNITY_REQUIREMENTS_MAX_LENGTH}
          </span>
        </div>
        <textarea
          id="opportunity-requirements"
          name="requirements"
          rows={4}
          maxLength={OPPORTUNITY_REQUIREMENTS_MAX_LENGTH}
          value={requirements}
          onChange={(e) => setRequirements(e.target.value)}
          disabled={isPending}
          placeholder="e.g. Verified state-level athlete, active competition schedule, logo placement..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-6 text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:cursor-not-allowed disabled:bg-slate-50"
        />
      </div>

      {state.error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {state.error}
        </div>
      )}

      {state.success && state.message && (
        <div
          role="status"
          className="rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800"
        >
          {state.message}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
        <Link
          href="/sponsor/opportunities"
          className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-teal-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500/30 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending
            ? isEdit
              ? 'Saving Changes...'
              : 'Publishing...'
            : isEdit
              ? 'Save Changes'
              : 'Publish Opportunity'}
        </button>
      </div>
    </form>
  )
}
