'use client'

import { useActionState, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { SPONSOR_BUDGET_RANGES } from '@/lib/validation'
import {
  updateSponsorProfile,
  type SponsorProfileActionState,
} from './actions'

const INITIAL_STATE: SponsorProfileActionState = {
  success: false,
  error: null,
  message: null,
}

type SponsorProfileFormProps = {
  initialCompanyName: string
  initialIndustry: string
  initialBudgetRange: string
  initialInterests: string
}

export function SponsorProfileForm({
  initialCompanyName,
  initialIndustry,
  initialBudgetRange,
  initialInterests,
}: SponsorProfileFormProps) {
  const router = useRouter()
  const [companyName, setCompanyName] = useState(initialCompanyName)
  const [industry, setIndustry] = useState(initialIndustry)
  const [budgetRange, setBudgetRange] = useState(initialBudgetRange)
  const [interests, setInterests] = useState(initialInterests)

  const [state, formAction, isPending] = useActionState(
    updateSponsorProfile,
    INITIAL_STATE
  )

  useEffect(() => {
    if (state.success) {
      router.refresh()
    }
  }, [state.success, router])

  const budgetOptions =
    initialBudgetRange &&
    !(SPONSOR_BUDGET_RANGES as readonly string[]).includes(initialBudgetRange)
      ? [initialBudgetRange, ...SPONSOR_BUDGET_RANGES]
      : [...SPONSOR_BUDGET_RANGES]

  return (
    <form action={formAction} className="space-y-6">
      <div>
        <label
          htmlFor="sponsor-company-name"
          className="mb-1.5 block text-sm font-medium text-slate-800"
        >
          Company Name *
        </label>
        <input
          id="sponsor-company-name"
          name="company_name"
          type="text"
          required
          maxLength={120}
          value={companyName}
          onChange={(e) => setCompanyName(e.target.value)}
          disabled={isPending}
          placeholder="Enter your company or brand name"
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:cursor-not-allowed disabled:bg-slate-50"
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label
            htmlFor="sponsor-industry"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Industry
          </label>
          <input
            id="sponsor-industry"
            name="industry"
            type="text"
            maxLength={80}
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            disabled={isPending}
            placeholder="e.g. Sportswear, Nutrition, Technology"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:cursor-not-allowed disabled:bg-slate-50"
          />
        </div>

        <div>
          <label
            htmlFor="sponsor-budget-range"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Sponsorship Budget Range
          </label>
          <select
            id="sponsor-budget-range"
            name="budget_range"
            value={budgetRange}
            onChange={(e) => setBudgetRange(e.target.value)}
            disabled={isPending}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:cursor-not-allowed disabled:bg-slate-50"
          >
            <option value="">Select budget range</option>
            {budgetOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <label
            htmlFor="sponsor-interests"
            className="text-sm font-medium text-slate-800"
          >
            Sponsorship Interests
          </label>
          <span className="text-xs text-slate-500">
            {interests.length}/1000
          </span>
        </div>
        <textarea
          id="sponsor-interests"
          name="interests"
          rows={5}
          maxLength={1000}
          value={interests}
          onChange={(e) => setInterests(e.target.value)}
          disabled={isPending}
          placeholder="e.g. Grassroots athletics, youth football, equipment support..."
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
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-teal-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500/30 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? 'Saving Changes...' : 'Save Company Profile'}
        </button>
      </div>
    </form>
  )
}
