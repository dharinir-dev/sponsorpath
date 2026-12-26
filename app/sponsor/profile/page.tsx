import { Suspense } from 'react'
import Link from 'next/link'
import { requireRole } from '@/lib/auth'
import { AppShell } from '@/components/AppShell'
import type { SponsorProfileRow } from '@/lib/types'
import { SponsorProfileForm } from './SponsorProfileForm'

export const metadata = {
  title: 'Company Profile',
}

async function SponsorProfileContent() {
  const { supabase, user, profile } = await requireRole('sponsor')

  const { data: sponsorProfile, error } = await supabase
    .from('sponsor_profiles')
    .select('user_id, company_name, industry, budget_range, interests')
    .eq('user_id', user.id)
    .maybeSingle<SponsorProfileRow>()

  return (
    <AppShell role={profile.role}>
      <section className="overflow-hidden rounded-2xl bg-slate-900 px-6 py-8 text-white shadow-sm sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
          Sponsor Account
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          Company Profile
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
          Update your organization details, industry focus, budget range, and
          sponsorship interests.
        </p>
      </section>

      {error ? (
        <div
          role="alert"
          className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700"
        >
          Unable to load your company profile right now. Please refresh and try
          again.
        </div>
      ) : !sponsorProfile ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            Complete your sponsor onboarding first
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            We could not find a company profile for your account yet. Complete
            onboarding to create it before editing.
          </p>
          <Link
            href="/onboarding/sponsor"
            className="mt-6 inline-flex rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700"
          >
            Complete Sponsor Profile
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-1">
            <h2 className="text-base font-semibold text-slate-900">
              Account Summary
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="border-b border-slate-100 pb-3">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Account Contact
                </dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {profile.full_name || 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  City
                </dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {profile.city || 'Not provided'}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-2">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Edit Company Profile
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Your company name and industry are shown to athletes on your
              opportunities and sponsorship offers.
            </p>

            <div className="mt-6">
              <SponsorProfileForm
                initialCompanyName={sponsorProfile.company_name ?? ''}
                initialIndustry={sponsorProfile.industry ?? ''}
                initialBudgetRange={sponsorProfile.budget_range ?? ''}
                initialInterests={sponsorProfile.interests ?? ''}
              />
            </div>
          </section>
        </div>
      )}
    </AppShell>
  )
}

export default function SponsorProfilePage() {
  return (
    <Suspense fallback={<SponsorProfileSkeleton />}>
      <SponsorProfileContent />
    </Suspense>
  )
}

function SponsorProfileSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl animate-pulse space-y-6">
        <div className="h-36 rounded-2xl bg-slate-200" />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="h-44 rounded-2xl bg-slate-200" />
          <div className="h-96 rounded-2xl bg-slate-200 lg:col-span-2" />
        </div>
      </div>
    </div>
  )
}
