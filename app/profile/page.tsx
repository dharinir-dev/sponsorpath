import { Suspense } from 'react'
import Link from 'next/link'
import { requireRole } from '@/lib/auth'
import { AppShell } from '@/components/AppShell'
import { StatusBadge } from '@/components/StatusBadge'
import type { AthleteProfileRow } from '@/lib/types'
import { AthleteProfileForm } from './AthleteProfileForm'

export const metadata = {
  title: 'My Athlete Profile',
}

async function AthleteProfileContent() {
  const { supabase, user, profile } = await requireRole('athlete')

  const { data: athleteProfile, error } = await supabase
    .from('athlete_profiles')
    .select(
      'user_id, sport, age_group, level, bio, funding_goal, verification_status'
    )
    .eq('user_id', user.id)
    .maybeSingle<AthleteProfileRow>()

  return (
    <AppShell role={profile.role}>
      <section className="overflow-hidden rounded-2xl bg-slate-900 px-6 py-8 text-white shadow-sm sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
              Athlete Account
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              My Athlete Profile
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
              Keep your sport details, bio, and funding goals up to date so
              sponsors can evaluate your profile accurately.
            </p>
          </div>

          {athleteProfile && (
            <StatusBadge
              status={athleteProfile.verification_status}
              prefix="Verification"
              className="w-fit"
            />
          )}
        </div>
      </section>

      {error ? (
        <div
          role="alert"
          className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700"
        >
          Unable to load your athlete profile right now. Please refresh and try
          again.
        </div>
      ) : !athleteProfile ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            Complete your athlete onboarding first
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            We could not find an athlete profile for your account yet. Complete
            onboarding to create it before editing.
          </p>
          <Link
            href="/onboarding/athlete"
            className="mt-6 inline-flex rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Complete Athlete Profile
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <section className="space-y-6 lg:col-span-1">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900">
                Verification Status
              </h2>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Verification is managed by SponsorPath administrators and cannot
                be modified from your account.
              </p>
              <div className="mt-4">
                <StatusBadge status={athleteProfile.verification_status} />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900">
                Account Summary
              </h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="border-b border-slate-100 pb-3">
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Full Name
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
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-2">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Edit Athlete Profile
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Changes saved here will appear on your dashboard and to sponsors
              who view your profile.
            </p>

            <div className="mt-6">
              <AthleteProfileForm
                initialSport={athleteProfile.sport ?? ''}
                initialAgeGroup={athleteProfile.age_group ?? ''}
                initialLevel={athleteProfile.level ?? ''}
                initialBio={athleteProfile.bio ?? ''}
                initialFundingGoal={
                  athleteProfile.funding_goal !== null &&
                  athleteProfile.funding_goal !== undefined
                    ? String(athleteProfile.funding_goal)
                    : ''
                }
              />
            </div>
          </section>
        </div>
      )}
    </AppShell>
  )
}

export default function AthleteProfilePage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <AthleteProfileContent />
    </Suspense>
  )
}

function ProfileSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl animate-pulse space-y-6">
        <div className="h-36 rounded-2xl bg-slate-200" />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="h-56 rounded-2xl bg-slate-200" />
          <div className="h-96 rounded-2xl bg-slate-200 lg:col-span-2" />
        </div>
      </div>
    </div>
  )
}
