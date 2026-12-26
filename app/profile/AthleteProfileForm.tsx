'use client'

import { useActionState, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ATHLETE_AGE_GROUPS, ATHLETE_LEVELS } from '@/lib/validation'
import { updateAthleteProfile, type ProfileActionState } from './actions'

const INITIAL_STATE: ProfileActionState = {
  success: false,
  error: null,
  message: null,
}

type AthleteProfileFormProps = {
  initialSport: string
  initialAgeGroup: string
  initialLevel: string
  initialBio: string
  initialFundingGoal: string
}

export function AthleteProfileForm({
  initialSport,
  initialAgeGroup,
  initialLevel,
  initialBio,
  initialFundingGoal,
}: AthleteProfileFormProps) {
  const router = useRouter()
  const [sport, setSport] = useState(initialSport)
  const [ageGroup, setAgeGroup] = useState(initialAgeGroup)
  const [level, setLevel] = useState(initialLevel)
  const [bio, setBio] = useState(initialBio)
  const [fundingGoal, setFundingGoal] = useState(initialFundingGoal)

  const [state, formAction, isPending] = useActionState(
    updateAthleteProfile,
    INITIAL_STATE
  )

  useEffect(() => {
    if (state.success) {
      router.refresh()
    }
  }, [state.success, router])

  const ageGroupOptions =
    initialAgeGroup &&
    !(ATHLETE_AGE_GROUPS as readonly string[]).includes(initialAgeGroup)
      ? [initialAgeGroup, ...ATHLETE_AGE_GROUPS]
      : [...ATHLETE_AGE_GROUPS]

  const levelOptions =
    initialLevel && !(ATHLETE_LEVELS as readonly string[]).includes(initialLevel)
      ? [initialLevel, ...ATHLETE_LEVELS]
      : [...ATHLETE_LEVELS]

  return (
    <form action={formAction} className="space-y-6">
      <div>
        <label
          htmlFor="athlete-sport"
          className="mb-1.5 block text-sm font-medium text-slate-800"
        >
          Sport *
        </label>
        <input
          id="athlete-sport"
          name="sport"
          type="text"
          required
          maxLength={60}
          value={sport}
          onChange={(e) => setSport(e.target.value)}
          disabled={isPending}
          placeholder="e.g. Badminton, Athletics, Football"
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:cursor-not-allowed disabled:bg-slate-50"
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label
            htmlFor="athlete-age-group"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Age Group
          </label>
          <select
            id="athlete-age-group"
            name="age_group"
            value={ageGroup}
            onChange={(e) => setAgeGroup(e.target.value)}
            disabled={isPending}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:cursor-not-allowed disabled:bg-slate-50"
          >
            <option value="">Select age group</option>
            {ageGroupOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="athlete-level"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Competition Level
          </label>
          <select
            id="athlete-level"
            name="level"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            disabled={isPending}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:cursor-not-allowed disabled:bg-slate-50"
          >
            <option value="">Select your level</option>
            {levelOptions.map((option) => (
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
            htmlFor="athlete-bio"
            className="text-sm font-medium text-slate-800"
          >
            Bio
          </label>
          <span className="text-xs text-slate-500">{bio.length}/2000</span>
        </div>
        <textarea
          id="athlete-bio"
          name="bio"
          rows={5}
          maxLength={2000}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          disabled={isPending}
          placeholder="Describe your achievements, training background, and sporting journey..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-6 text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:cursor-not-allowed disabled:bg-slate-50"
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <label
            htmlFor="athlete-funding-goal"
            className="text-sm font-medium text-slate-800"
          >
            Funding Goal
          </label>
          <span className="text-xs text-slate-500">
            {fundingGoal.length}/500
          </span>
        </div>
        <textarea
          id="athlete-funding-goal"
          name="funding_goal"
          rows={3}
          maxLength={500}
          value={fundingGoal}
          onChange={(e) => setFundingGoal(e.target.value)}
          disabled={isPending}
          placeholder="e.g. Training, equipment, travel expenses..."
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
          className="rounded-lg bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-500/30 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? 'Saving Changes...' : 'Save Athlete Profile'}
        </button>
      </div>
    </form>
  )
}
