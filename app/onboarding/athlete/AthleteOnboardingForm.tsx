'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { SponsorPathLogo } from '@/components/SponsorPathLogo'

export default function AthleteOnboardingForm() {
  const router = useRouter()

  const [sport, setSport] = useState('')
  const [ageGroup, setAgeGroup] = useState('')
  const [level, setLevel] = useState('')
  const [bio, setBio] = useState('')
  const [fundingGoal, setFundingGoal] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')

    if (!sport.trim()) {
      setError('Please enter your sport.')
      return
    }

    setLoading(true)

    try {
      const supabase = createClient()

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError || !user) {
        setError('Please log in again.')
        return
      }

      const { error: insertError } = await supabase
        .from('athlete_profiles')
        .insert({
          user_id: user.id,
          sport: sport.trim(),
          age_group: ageGroup || null,
          level: level || null,
          bio: bio.trim() || null,
          funding_goal: fundingGoal.trim() || null,
        })

      if (insertError) {
        throw insertError
      }

      router.push('/dashboard')
      router.refresh()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex justify-center">
          <SponsorPathLogo />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <span className="inline-flex items-center rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700 ring-1 ring-teal-200">
            Athlete Profile Setup
          </span>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
            Athlete Onboarding
          </h1>

          <p className="mt-2 text-slate-600">
            Tell us about yourself and your sporting journey.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-6">
            <div>
              <label
                htmlFor="sport"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Sport *
              </label>
              <input
                id="sport"
                required
                value={sport}
                onChange={(e) => setSport(e.target.value)}
                placeholder="e.g. Badminton, Athletics, Football"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="age-group"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Age Group
              </label>
              <select
                id="age-group"
                value={ageGroup}
                onChange={(e) => setAgeGroup(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              >
                <option value="">Select age group</option>
                <option value="Under 18">Under 18</option>
                <option value="18-23">18-23</option>
                <option value="24-30">24-30</option>
                <option value="Above 30">Above 30</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="level"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Competition Level
              </label>
              <select
                id="level"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              >
                <option value="">Select your level</option>
                <option value="District">District</option>
                <option value="State">State</option>
                <option value="National">National</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="bio"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                About You
              </label>
              <textarea
                id="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Describe your achievements and sporting journey..."
                rows={4}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="funding-goal"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                What do you need funding for?
              </label>
              <textarea
                id="funding-goal"
                value={fundingGoal}
                onChange={(e) => setFundingGoal(e.target.value)}
                placeholder="e.g. Training, equipment, travel expenses..."
                rows={3}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-slate-900 px-6 py-3 font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Saving Profile...' : 'Complete Athlete Profile'}
            </button>
          </form>
        </div>
      </div>
    </main>
  )
}
