'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { SponsorPathLogo } from '@/components/SponsorPathLogo'

export default function SponsorOnboardingForm() {
  const router = useRouter()

  const [companyName, setCompanyName] = useState('')
  const [industry, setIndustry] = useState('')
  const [budgetRange, setBudgetRange] = useState('')
  const [interests, setInterests] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')

    if (!companyName.trim()) {
      setError('Please enter your company name.')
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
        .from('sponsor_profiles')
        .insert({
          user_id: user.id,
          company_name: companyName.trim(),
          industry: industry.trim() || null,
          budget_range: budgetRange || null,
          interests: interests.trim() || null,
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
            Sponsor Profile Setup
          </span>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
            Sponsor Onboarding
          </h1>

          <p className="mt-2 text-slate-600">
            Share your organization details and the sporting talent you are
            interested in supporting.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-6">
            <div>
              <label
                htmlFor="company-name"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Company Name *
              </label>
              <input
                id="company-name"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Enter your company or brand name"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="industry"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Industry
              </label>
              <input
                id="industry"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g. Sportswear, Nutrition, Technology, Healthcare"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="budget-range"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Sponsorship Budget Range
              </label>
              <select
                id="budget-range"
                value={budgetRange}
                onChange={(e) => setBudgetRange(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              >
                <option value="">Select budget range</option>
                <option value="Under $1,000">Under $1,000</option>
                <option value="$1,000 - $5,000">$1,000 - $5,000</option>
                <option value="$5,000 - $25,000">$5,000 - $25,000</option>
                <option value="Above $25,000">Above $25,000</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="interests"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Sponsorship Interests
              </label>
              <textarea
                id="interests"
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
                placeholder="e.g. Grassroots athletics, youth football, equipment support..."
                rows={4}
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
              {loading ? 'Saving Profile...' : 'Complete Sponsor Profile'}
            </button>
          </form>
        </div>
      </div>
    </main>
  )
}
