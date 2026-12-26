import { Suspense } from 'react'
import Link from 'next/link'
import { requireRole } from '@/lib/auth'
import { AppShell } from '@/components/AppShell'
import { StatusBadge } from '@/components/StatusBadge'
import { ApplicationReviewButtons } from '@/components/ApplicationReviewButtons'
import { formatDate } from '@/lib/format'
import {
  ALLOWED_APPLICATION_STATUSES,
  isApplicationStatus,
} from '@/lib/validation'
import type {
  ApplicationStatus,
  AthleteProfileRow,
  OpportunityApplicationRow,
  ProfileRow,
  SponsorshipOpportunityRow,
} from '@/lib/types'

export const metadata = {
  title: 'Review Applications',
}

type PageSearchParams = Promise<{ [key: string]: string | string[] | undefined }>

type StatusFilter = 'all' | ApplicationStatus

type OpportunitySummary = Pick<
  SponsorshipOpportunityRow,
  'id' | 'title' | 'sport' | 'status'
>

type PublicAthleteIdentity = Pick<ProfileRow, 'id' | 'full_name' | 'city'>

const FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'withdrawn', label: 'Withdrawn' },
]

function parseStatusFilter(raw: string | string[] | undefined): StatusFilter {
  const value = (Array.isArray(raw) ? raw[0] : raw)?.trim().toLowerCase()
  if (!value || value === 'all') return 'all'
  return isApplicationStatus(value) ? value : 'all'
}

async function SponsorApplicationsContent({
  searchParams,
}: {
  searchParams: PageSearchParams
}) {
  const { supabase, user, profile } = await requireRole('sponsor')
  const params = await searchParams
  const activeFilter = parseStatusFilter(params.status)

  const { data: sponsorOpportunities, error: opportunitiesError } =
    await supabase
      .from('sponsorship_opportunities')
      .select('id, title, sport, status')
      .eq('sponsor_id', user.id)
      .order('created_at', { ascending: false })
      .returns<OpportunitySummary[]>()

  const ownedOpportunities = sponsorOpportunities ?? []
  const opportunityMap = new Map<string, OpportunitySummary>()
  for (const opp of ownedOpportunities) {
    opportunityMap.set(opp.id, opp)
  }
  const opportunityIds = ownedOpportunities.map((opp) => opp.id)

  let allApplications: OpportunityApplicationRow[] = []
  let applicationsError = false

  if (!opportunitiesError && opportunityIds.length > 0) {
    const { data: applications, error } = await supabase
      .from('opportunity_applications')
      .select(
        'id, opportunity_id, athlete_id, message, status, created_at, updated_at'
      )
      .in('opportunity_id', opportunityIds)
      .order('created_at', { ascending: false })
      .returns<OpportunityApplicationRow[]>()

    if (error) {
      applicationsError = true
    } else {
      allApplications = applications ?? []
    }
  }

  const athleteIds = Array.from(
    new Set(allApplications.map((app) => app.athlete_id))
  )

  // Separate queries without assuming FK relationships or exposing private fields.
  const identityMap = new Map<string, PublicAthleteIdentity>()
  const athleteProfileMap = new Map<string, AthleteProfileRow>()

  if (!opportunitiesError && !applicationsError && athleteIds.length > 0) {
    const [identitiesResult, athleteProfilesResult] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, full_name, city')
        .in('id', athleteIds)
        .returns<PublicAthleteIdentity[]>(),
      supabase
        .from('athlete_profiles')
        .select(
          'user_id, sport, age_group, level, bio, funding_goal, verification_status'
        )
        .in('user_id', athleteIds)
        .returns<AthleteProfileRow[]>(),
    ])

    for (const row of identitiesResult.data ?? []) {
      identityMap.set(row.id, row)
    }
    for (const row of athleteProfilesResult.data ?? []) {
      athleteProfileMap.set(row.user_id, row)
    }
  }

  const statusCounts: Record<StatusFilter, number> = {
    all: allApplications.length,
    pending: 0,
    accepted: 0,
    rejected: 0,
    withdrawn: 0,
  }

  for (const app of allApplications) {
    const normalized = app.status.toLowerCase()
    if ((ALLOWED_APPLICATION_STATUSES as readonly string[]).includes(normalized)) {
      statusCounts[normalized as ApplicationStatus] += 1
    }
  }

  const filteredApplications =
    activeFilter === 'all'
      ? allApplications
      : allApplications.filter(
          (app) => app.status.toLowerCase() === activeFilter
        )

  const hasLoadError = Boolean(opportunitiesError) || applicationsError

  return (
    <AppShell role={profile.role}>
      <section className="overflow-hidden rounded-2xl bg-slate-900 px-6 py-8 text-white shadow-sm sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
              Sponsor Applications
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Review Athlete Applications
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
              Review applications submitted to your sponsorship opportunities
              and accept or reject pending requests.
            </p>
          </div>

          <Link
            href="/athletes"
            className="inline-flex w-fit items-center justify-center rounded-lg bg-teal-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-teal-400"
          >
            Discover Athletes
          </Link>
        </div>
      </section>

      <nav
        aria-label="Filter applications by status"
        className="mt-6 flex flex-wrap gap-2"
      >
        {FILTER_OPTIONS.map((option) => {
          const isActive = activeFilter === option.value
          const href =
            option.value === 'all'
              ? '/sponsor/applications'
              : `/sponsor/applications?status=${option.value}`

          return (
            <Link
              key={option.value}
              href={href}
              aria-current={isActive ? 'page' : undefined}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
                isActive
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:text-teal-800'
              }`}
            >
              <span>{option.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                  isActive
                    ? 'bg-teal-500/20 text-teal-200'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {statusCounts[option.value]}
              </span>
            </Link>
          )
        })}
      </nav>

      {hasLoadError ? (
        <div
          role="alert"
          className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700"
        >
          <p className="font-semibold">Unable to load applications</p>
          <p className="mt-1">
            Something went wrong while fetching applications for your
            opportunities. Please refresh the page and try again.
          </p>
        </div>
      ) : filteredApplications.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            {ownedOpportunities.length === 0
              ? 'No sponsorship opportunities yet'
              : activeFilter === 'all'
                ? 'No applications received yet'
                : `No ${activeFilter} applications`}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            {ownedOpportunities.length === 0
              ? 'Applications submitted to your opportunities will appear here once you have published opportunities.'
              : activeFilter === 'all'
                ? 'When athletes apply to your sponsorship opportunities, their profiles and messages will appear here for review.'
                : `You do not currently have any applications with the "${activeFilter}" status.`}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {activeFilter !== 'all' && (
              <Link
                href="/sponsor/applications"
                className="inline-flex rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                View All Applications
              </Link>
            )}
            <Link
              href="/athletes"
              className="inline-flex rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Discover Athletes
            </Link>
          </div>
        </div>
      ) : (
        <>
          <p className="mt-6 text-sm text-slate-600">
            Showing{' '}
            <span className="font-semibold text-slate-900">
              {filteredApplications.length}
            </span>{' '}
            {filteredApplications.length === 1
              ? 'application'
              : 'applications'}
            {activeFilter !== 'all' ? ` (${activeFilter})` : ''}
          </p>

          <div className="mt-4 space-y-5">
            {filteredApplications.map((app) => {
              const opportunity = opportunityMap.get(app.opportunity_id)
              const identity = identityMap.get(app.athlete_id)
              const athleteProfile = athleteProfileMap.get(app.athlete_id)
              const athleteName = identity?.full_name || 'Athlete Applicant'
              const isPending = app.status.toLowerCase() === 'pending'
              const opportunityTitle = opportunity?.title || 'your opportunity'

              return (
                <article
                  key={app.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-teal-300"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {(athleteProfile?.sport || opportunity?.sport) && (
                          <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-inset ring-teal-200">
                            {athleteProfile?.sport || opportunity?.sport}
                          </span>
                        )}
                        <StatusBadge status={app.status} />
                        {athleteProfile?.verification_status && (
                          <StatusBadge
                            status={athleteProfile.verification_status}
                            prefix="Profile"
                          />
                        )}
                      </div>

                      <h2 className="mt-3 text-xl font-bold tracking-tight text-slate-900">
                        {athleteProfile ? (
                          <Link
                            href={`/athletes/${app.athlete_id}`}
                            className="transition hover:text-teal-700"
                          >
                            {athleteName}
                          </Link>
                        ) : (
                          athleteName
                        )}
                      </h2>

                      <p className="mt-1 text-sm text-slate-600">
                        {identity?.city || 'City not specified'}
                        {athleteProfile?.level
                          ? ` · ${athleteProfile.level} Level`
                          : ''}
                        {opportunity?.title ? (
                          <>
                            {' '}
                            · Applied to{' '}
                            <span className="font-semibold text-slate-800">
                              {opportunity.title}
                            </span>
                          </>
                        ) : null}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
                      {athleteProfile && (
                        <Link
                          href={`/athletes/${app.athlete_id}`}
                          className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
                        >
                          View Profile
                        </Link>
                      )}

                      {isPending && (
                        <ApplicationReviewButtons
                          applicationId={app.id}
                          athleteName={athleteName}
                          opportunityTitle={opportunityTitle}
                        />
                      )}
                    </div>
                  </div>

                  <dl className="mt-5 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Opportunity
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-slate-800">
                        {opportunity?.title || 'Not available'}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Sport
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-slate-800">
                        {athleteProfile?.sport ||
                          opportunity?.sport ||
                          'Not specified'}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Competition Level
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-slate-800">
                        {athleteProfile?.level || 'Not specified'}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Submitted On
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-slate-800">
                        {formatDate(app.created_at)}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 grid gap-4 lg:grid-cols-2">
                    <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Athlete Bio
                      </p>
                      <p className="mt-1.5 whitespace-pre-line text-sm leading-6 text-slate-700">
                        {athleteProfile?.bio && athleteProfile.bio.trim() !== ''
                          ? athleteProfile.bio
                          : 'No bio available.'}
                      </p>
                    </div>

                    <div className="rounded-xl bg-teal-50/60 p-4 ring-1 ring-teal-100">
                      <p className="text-xs font-medium uppercase tracking-wide text-teal-800">
                        Funding Goal
                      </p>
                      <p className="mt-1.5 whitespace-pre-line text-sm leading-6 text-slate-800">
                        {athleteProfile?.funding_goal !== null &&
                        athleteProfile?.funding_goal !== undefined &&
                        String(athleteProfile.funding_goal).trim() !== ''
                          ? String(athleteProfile.funding_goal)
                          : 'No funding goal specified.'}
                      </p>
                    </div>
                  </div>

                  {app.message && app.message.trim() !== '' && (
                    <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Application Message
                      </p>
                      <p className="mt-1.5 whitespace-pre-line text-sm leading-6 text-slate-700">
                        {app.message}
                      </p>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        </>
      )}
    </AppShell>
  )
}

export default function SponsorApplicationsPage({
  searchParams,
}: {
  searchParams: PageSearchParams
}) {
  return (
    <Suspense fallback={<SponsorApplicationsSkeleton />}>
      <SponsorApplicationsContent searchParams={searchParams} />
    </Suspense>
  )
}

function SponsorApplicationsSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl animate-pulse space-y-6">
        <div className="h-36 rounded-2xl bg-slate-200" />
        <div className="flex gap-2">
          <div className="h-10 w-24 rounded-full bg-slate-200" />
          <div className="h-10 w-28 rounded-full bg-slate-200" />
          <div className="h-10 w-28 rounded-full bg-slate-200" />
          <div className="h-10 w-28 rounded-full bg-slate-200" />
        </div>
        <div className="space-y-4">
          <div className="h-60 rounded-2xl bg-slate-200" />
          <div className="h-60 rounded-2xl bg-slate-200" />
        </div>
      </div>
    </div>
  )
}
