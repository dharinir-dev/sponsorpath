import Link from 'next/link'
import { io } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { SponsorPathLogo } from '@/components/SponsorPathLogo'
import { AppShell } from '@/components/AppShell'
import {
  AthleteAnalyticsSection,
  SponsorAnalyticsSection,
} from '@/components/DashboardAnalytics'
import { getAthleteAnalytics, getSponsorAnalytics } from '@/lib/analytics'
import type { AthleteAnalytics, SponsorAnalytics } from '@/lib/types'
import { handleLogout } from './actions'

type ProfileRow = {
  full_name: string | null
  role: string | null
  city: string | null
  created_at: string | null
}

type AthleteProfileRow = {
  sport: string | null
  age_group: string | null
  level: string | null
  bio: string | null
  funding_goal: string | number | null
  verification_status: string | null
}

type SponsorProfileRow = {
  company_name: string | null
  industry: string | null
  budget_range: string | null
  interests: string | null
}

function formatDate(dateString: string | null) {
  if (!dateString) return 'Not available'
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return 'Not available'
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(date)
}

function formatStatusLabel(status: string | null) {
  if (!status) return 'Pending'
  return status
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

function getVerificationBadgeClasses(status: string | null) {
  const normalized = (status ?? '').toLowerCase()
  if (normalized === 'verified' || normalized === 'approved') {
    return 'bg-teal-50 text-teal-800 ring-teal-200'
  }
  if (normalized === 'rejected') {
    return 'bg-red-50 text-red-700 ring-red-200'
  }
  return 'bg-amber-50 text-amber-800 ring-amber-200'
}

export default async function DashboardPage() {
  await io()

  const supabase = await createClient()

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    redirect('/login')
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('full_name, role, city, created_at')
    .eq('id', user.id)
    .single<ProfileRow>()

  if (profileError || !profile) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
        <div className="mb-6">
          <SponsorPathLogo />
        </div>
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">
            Unable to load your profile
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            We couldn&apos;t retrieve your profile details right now. Please try
            logging out and signing back in, or contact support if the issue
            continues.
          </p>
          <form action={handleLogout} className="mt-6">
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Logout
            </button>
          </form>
        </div>
      </main>
    )
  }

  const isAthlete = profile.role === 'athlete'
  const isSponsor = profile.role === 'sponsor'

  let athleteProfile: AthleteProfileRow | null = null
  let sponsorProfile: SponsorProfileRow | null = null
  let athleteAnalytics: AthleteAnalytics | null = null
  let athleteAnalyticsError: string | null = null
  let sponsorAnalytics: SponsorAnalytics | null = null
  let sponsorAnalyticsError: string | null = null

  if (isAthlete) {
    const [profileRes, analyticsRes] = await Promise.all([
      supabase
        .from('athlete_profiles')
        .select('sport, age_group, level, bio, funding_goal, verification_status')
        .eq('user_id', user.id)
        .maybeSingle<AthleteProfileRow>(),
      getAthleteAnalytics(supabase, user.id),
    ])
    athleteProfile = profileRes.data
    athleteAnalytics = analyticsRes.data
    athleteAnalyticsError = analyticsRes.error
  } else if (isSponsor) {
    const [profileRes, analyticsRes] = await Promise.all([
      supabase
        .from('sponsor_profiles')
        .select('company_name, industry, budget_range, interests')
        .eq('user_id', user.id)
        .maybeSingle<SponsorProfileRow>(),
      getSponsorAnalytics(supabase, user.id),
    ])
    sponsorProfile = profileRes.data
    sponsorAnalytics = analyticsRes.data
    sponsorAnalyticsError = analyticsRes.error
  }

  const displayName = profile.full_name || 'Member'
  const roleLabel = isAthlete
    ? 'Athlete'
    : isSponsor
      ? 'Sponsor'
      : profile.role || 'Member'

  return (
    <AppShell role={profile.role}>
      <section className="overflow-hidden rounded-2xl bg-slate-900 p-6 text-white shadow-sm sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-teal-300">
                SponsorPath Dashboard
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                Welcome back, {displayName}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-300">
                {isAthlete
                  ? 'Manage your athlete profile and review the details sponsors will see.'
                  : 'Review your organization profile and sponsorship focus areas.'}
              </p>
            </div>

            {isAthlete && athleteProfile && (
              <span
                className={`inline-flex w-fit items-center rounded-full px-3.5 py-1.5 text-xs font-semibold ring-1 ${getVerificationBadgeClasses(
                  athleteProfile.verification_status
                )}`}
              >
                Status: {formatStatusLabel(athleteProfile.verification_status)}
              </span>
            )}
          </div>
        </section>

        {isAthlete && (
          <AthleteAnalyticsSection
            analytics={athleteAnalytics}
            error={athleteAnalyticsError}
          />
        )}

        {isSponsor && (
          <SponsorAnalyticsSection
            analytics={sponsorAnalytics}
            error={sponsorAnalyticsError}
          />
        )}

        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-1">
            <h2 className="text-base font-semibold text-slate-900">
              Account Overview
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Your core account details (private to you).
            </p>

            <dl className="mt-6 space-y-4 text-sm">
              <div className="border-b border-slate-100 pb-3">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Full Name
                </dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {displayName}
                </dd>
              </div>

              <div className="border-b border-slate-100 pb-3">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Account Type
                </dt>
                <dd className="mt-1 font-medium text-slate-900">{roleLabel}</dd>
              </div>

              <div className="border-b border-slate-100 pb-3">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  City
                </dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {profile.city || 'Not provided'}
                </dd>
              </div>

              <div className="border-b border-slate-100 pb-3">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Email
                </dt>
                <dd className="mt-1 break-all font-medium text-slate-900">
                  {user.email || 'Not provided'}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Member Since
                </dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {formatDate(profile.created_at)}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
            {isAthlete && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Athlete Profile
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Your sporting discipline, level, and funding needs.
                    </p>
                  </div>
                </div>

                {athleteProfile ? (
                  <div className="mt-6 space-y-6">
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Sport
                        </p>
                        <p className="mt-1.5 font-semibold text-slate-900">
                          {athleteProfile.sport || 'Not provided'}
                        </p>
                      </div>

                      <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Age Group
                        </p>
                        <p className="mt-1.5 font-semibold text-slate-900">
                          {athleteProfile.age_group || 'Not provided'}
                        </p>
                      </div>

                      <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Competition Level
                        </p>
                        <p className="mt-1.5 font-semibold text-slate-900">
                          {athleteProfile.level || 'Not provided'}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4">
                      <h3 className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Bio
                      </h3>
                      <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700">
                        {athleteProfile.bio ||
                          'No bio added yet. Share your sporting background and achievements.'}
                      </p>
                    </div>

                    <div className="rounded-xl border border-teal-100 bg-teal-50/60 p-4">
                      <h3 className="text-xs font-medium uppercase tracking-wide text-teal-800">
                        Funding Goal
                      </h3>
                      <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-800">
                        {athleteProfile.funding_goal !== null &&
                        String(athleteProfile.funding_goal).trim() !== ''
                          ? String(athleteProfile.funding_goal)
                          : 'No funding goal specified yet.'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Complete your athlete profile
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Add your sport, competition level, bio, and funding goal
                      to finish setting up your account.
                    </p>
                    <Link
                      href="/onboarding/athlete"
                      className="mt-4 inline-flex items-center rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                    >
                      Complete Athlete Profile
                    </Link>
                  </div>
                )}
              </>
            )}

            {isSponsor && (
              <>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Sponsor Profile
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Your company profile, budget range, and sponsorship
                    interests.
                  </p>
                </div>

                {sponsorProfile ? (
                  <div className="mt-6 space-y-6">
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Company
                        </p>
                        <p className="mt-1.5 font-semibold text-slate-900">
                          {sponsorProfile.company_name || 'Not provided'}
                        </p>
                      </div>

                      <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Industry
                        </p>
                        <p className="mt-1.5 font-semibold text-slate-900">
                          {sponsorProfile.industry || 'Not provided'}
                        </p>
                      </div>

                      <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Budget Range
                        </p>
                        <p className="mt-1.5 font-semibold text-slate-900">
                          {sponsorProfile.budget_range || 'Not provided'}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-teal-100 bg-teal-50/60 p-4">
                      <h3 className="text-xs font-medium uppercase tracking-wide text-teal-800">
                        Sponsorship Interests
                      </h3>
                      <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-800">
                        {sponsorProfile.interests ||
                          'No sponsorship interests specified yet.'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Complete your sponsor profile
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Add your company details, industry, budget range, and
                      sponsorship interests to finish setting up your account.
                    </p>
                    <Link
                      href="/onboarding/sponsor"
                      className="mt-4 inline-flex items-center rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700"
                    >
                      Complete Sponsor Profile
                    </Link>
                  </div>
                )}
              </>
            )}

            {!isAthlete && !isSponsor && (
              <div className="rounded-xl bg-slate-50 p-6 text-sm text-slate-700">
                Your account type is currently listed as{' '}
                <strong>{roleLabel}</strong>. Please contact support if you need
                assistance updating your profile.
              </div>
            )}
          </section>
        </div>
    </AppShell>
  )
}
