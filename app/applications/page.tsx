import { Suspense } from 'react'
import Link from 'next/link'
import { requireRole } from '@/lib/auth'
import { AppShell } from '@/components/AppShell'
import { StatusBadge } from '@/components/StatusBadge'
import { WithdrawApplicationButton } from '@/components/WithdrawApplicationButton'
import { formatBudgetRange, formatDate } from '@/lib/format'
import {
  ALLOWED_APPLICATION_STATUSES,
  isApplicationStatus,
} from '@/lib/validation'
import type {
  ApplicationStatus,
  OpportunityApplicationRow,
  SponsorPublicSummary,
  SponsorshipOpportunityRow,
} from '@/lib/types'

export const metadata = {
  title: 'My Applications',
}

type PageSearchParams = Promise<{ [key: string]: string | string[] | undefined }>

type OpportunitySummary = Pick<
  SponsorshipOpportunityRow,
  | 'id'
  | 'sponsor_id'
  | 'title'
  | 'sport'
  | 'location'
  | 'budget_min'
  | 'budget_max'
  | 'currency'
  | 'status'
>

type StatusFilter = 'all' | ApplicationStatus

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

async function ApplicationsContent({
  searchParams,
}: {
  searchParams: PageSearchParams
}) {
  const { supabase, user, profile } = await requireRole('athlete')
  const params = await searchParams
  const activeFilter = parseStatusFilter(params.status)

  const { data: applications, error: applicationsError } = await supabase
    .from('opportunity_applications')
    .select('id, opportunity_id, athlete_id, message, status, created_at, updated_at')
    .eq('athlete_id', user.id)
    .order('created_at', { ascending: false })
    .returns<OpportunityApplicationRow[]>()

  const allApplications = applications ?? []

  const opportunityIds = Array.from(
    new Set(allApplications.map((app) => app.opportunity_id))
  )

  const opportunityMap = new Map<string, OpportunitySummary>()
  let opportunityLookupError = false

  if (!applicationsError && opportunityIds.length > 0) {
    const { data: opportunities, error: oppError } = await supabase
      .from('sponsorship_opportunities')
      .select(
        'id, sponsor_id, title, sport, location, budget_min, budget_max, currency, status'
      )
      .in('id', opportunityIds)
      .returns<OpportunitySummary[]>()

    if (oppError) {
      opportunityLookupError = true
    } else {
      for (const opp of opportunities ?? []) {
        opportunityMap.set(opp.id, opp)
      }
    }
  }

  const sponsorIds = Array.from(
    new Set(Array.from(opportunityMap.values()).map((opp) => opp.sponsor_id))
  )

  const sponsorMap = new Map<string, SponsorPublicSummary>()
  if (sponsorIds.length > 0) {
    const { data: sponsors } = await supabase
      .from('sponsor_profiles')
      .select('user_id, company_name, industry')
      .in('user_id', sponsorIds)
      .returns<SponsorPublicSummary[]>()

    for (const s of sponsors ?? []) {
      sponsorMap.set(s.user_id, s)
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

  return (
    <AppShell role={profile.role}>
      <section className="overflow-hidden rounded-2xl bg-slate-900 px-6 py-8 text-white shadow-sm sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
              Athlete Applications
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              My Applications
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
              Track the sponsorship opportunities you have applied for and
              withdraw pending applications if needed.
            </p>
          </div>

          <Link
            href="/marketplace/opportunities"
            className="inline-flex w-fit items-center justify-center rounded-lg bg-teal-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-teal-400"
          >
            Browse Opportunities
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
              ? '/applications'
              : `/applications?status=${option.value}`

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

      {applicationsError ? (
        <div
          role="alert"
          className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700"
        >
          <p className="font-semibold">Unable to load your applications</p>
          <p className="mt-1">
            Something went wrong while retrieving your applications. Please
            refresh the page and try again.
          </p>
        </div>
      ) : (
        <>
          {opportunityLookupError && (
            <div
              role="alert"
              className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
            >
              Some opportunity details could not be loaded right now. Your
              application statuses and submission dates are still shown below.
            </div>
          )}

          {filteredApplications.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
              <h2 className="text-lg font-semibold text-slate-900">
                {activeFilter === 'all'
                  ? 'No applications yet'
                  : `No ${activeFilter} applications`}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
                {activeFilter === 'all'
                  ? 'When you apply for sponsorship opportunities in the marketplace, they will appear here.'
                  : `You do not currently have any applications with the "${activeFilter}" status.`}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {activeFilter !== 'all' && (
                  <Link
                    href="/applications"
                    className="inline-flex rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    View All Applications
                  </Link>
                )}
                <Link
                  href="/marketplace/opportunities"
                  className="inline-flex rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  Find Sponsorship Opportunities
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

              <div className="mt-4 space-y-4">
                {filteredApplications.map((app) => {
                  const opportunity = opportunityMap.get(app.opportunity_id)
                  const sponsor = opportunity
                    ? sponsorMap.get(opportunity.sponsor_id)
                    : undefined
                  const isPending = app.status.toLowerCase() === 'pending'

                  return (
                    <article
                      key={app.id}
                      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-teal-300"
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {opportunity?.sport && (
                              <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-inset ring-teal-200">
                                {opportunity.sport}
                              </span>
                            )}
                            <StatusBadge status={app.status} />
                            {opportunity && (
                              <StatusBadge
                                status={opportunity.status}
                                prefix="Opportunity"
                              />
                            )}
                          </div>

                          <h2 className="mt-3 text-xl font-bold tracking-tight text-slate-900">
                            {opportunity ? (
                              <Link
                                href={`/marketplace/opportunities/${opportunity.id}`}
                                className="transition hover:text-teal-700"
                              >
                                {opportunity.title}
                              </Link>
                            ) : (
                              <span className="text-slate-700">
                                Opportunity details unavailable
                              </span>
                            )}
                          </h2>

                          <p className="mt-1 text-sm text-slate-600">
                            {sponsor?.company_name ? (
                              <>
                                <span className="font-medium text-slate-800">
                                  {sponsor.company_name}
                                </span>
                                {sponsor.industry ? ` · ${sponsor.industry}` : ''}
                              </>
                            ) : opportunity ? (
                              'Sponsor not specified'
                            ) : (
                              'This opportunity may be closed or no longer accessible.'
                            )}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
                          <Link
                            href={`/marketplace/opportunities/${app.opportunity_id}`}
                            className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                          >
                            View Opportunity
                          </Link>

                          {isPending && (
                            <WithdrawApplicationButton
                              applicationId={app.id}
                              opportunityTitle={opportunity?.title}
                              buttonLabel="Withdraw"
                            />
                          )}
                        </div>
                      </div>

                      <dl className="mt-5 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
                        <div>
                          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                            Budget
                          </dt>
                          <dd className="mt-1 text-sm font-semibold text-teal-800">
                            {opportunity
                              ? formatBudgetRange(
                                  opportunity.budget_min,
                                  opportunity.budget_max,
                                  opportunity.currency
                                )
                              : 'Not available'}
                          </dd>
                        </div>

                        <div>
                          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                            Sport
                          </dt>
                          <dd className="mt-1 text-sm font-medium text-slate-800">
                            {opportunity?.sport || 'Not available'}
                          </dd>
                        </div>

                        <div>
                          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                            Submitted
                          </dt>
                          <dd className="mt-1 text-sm font-medium text-slate-800">
                            {formatDate(app.created_at)}
                          </dd>
                        </div>
                      </dl>

                      {app.message && app.message.trim() !== '' && (
                        <div className="mt-4 rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-100">
                          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                            Your Message
                          </p>
                          <p className="mt-1 whitespace-pre-line text-sm leading-6 text-slate-700">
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
        </>
      )}
    </AppShell>
  )
}

export default function ApplicationsPage({
  searchParams,
}: {
  searchParams: PageSearchParams
}) {
  return (
    <Suspense fallback={<ApplicationsSkeleton />}>
      <ApplicationsContent searchParams={searchParams} />
    </Suspense>
  )
}

function ApplicationsSkeleton() {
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
          <div className="h-44 rounded-2xl bg-slate-200" />
          <div className="h-44 rounded-2xl bg-slate-200" />
        </div>
      </div>
    </div>
  )
}
