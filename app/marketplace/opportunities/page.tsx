import { Suspense } from 'react'
import Link from 'next/link'
import { requireRole } from '@/lib/auth'
import { AppShell } from '@/components/AppShell'
import { StatusBadge } from '@/components/StatusBadge'
import { MarketplaceFilters } from '@/components/MarketplaceFilters'
import { formatBudgetRange, formatDate } from '@/lib/format'
import { escapeLikePattern, sanitizeSearchInput } from '@/lib/validation'
import type {
  SponsorPublicSummary,
  SponsorshipOpportunityRow,
} from '@/lib/types'

export const metadata = {
  title: 'Find Sponsorship Opportunities',
}

type OpportunityListItem = Pick<
  SponsorshipOpportunityRow,
  | 'id'
  | 'sponsor_id'
  | 'title'
  | 'description'
  | 'sport'
  | 'location'
  | 'budget_min'
  | 'budget_max'
  | 'currency'
  | 'requirements'
  | 'status'
  | 'created_at'
>

type PageSearchParams = Promise<{ [key: string]: string | string[] | undefined }>

async function OpportunitiesContent({
  searchParams,
}: {
  searchParams: PageSearchParams
}) {
  const { supabase, user, profile } = await requireRole('athlete')

  const params = await searchParams
  const q = sanitizeSearchInput(params.q)
  const sport = sanitizeSearchInput(params.sport, 60)
  const location = sanitizeSearchInput(params.location, 80)

  // Fetch available sports from open opportunities to populate filter dropdown
  const { data: sportsRows } = await supabase
    .from('sponsorship_opportunities')
    .select('sport')
    .eq('status', 'open')

  const availableSports = Array.from(
    new Set(
      (sportsRows ?? [])
        .map((row) => (row.sport ?? '').trim())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b))

  if (sport && !availableSports.some((s) => s.toLowerCase() === sport.toLowerCase())) {
    availableSports.unshift(sport)
  }

  let query = supabase
    .from('sponsorship_opportunities')
    .select(
      'id, sponsor_id, title, description, sport, location, budget_min, budget_max, currency, requirements, status, created_at'
    )
    .eq('status', 'open')
    .order('created_at', { ascending: false })

  if (q) {
    query = query.ilike('title', `%${escapeLikePattern(q)}%`)
  }
  if (sport) {
    query = query.ilike('sport', `%${escapeLikePattern(sport)}%`)
  }
  if (location) {
    query = query.ilike('location', `%${escapeLikePattern(location)}%`)
  }

  const { data: opportunities, error } = await query.returns<
    OpportunityListItem[]
  >()

  const items = opportunities ?? []
  const sponsorIds = Array.from(new Set(items.map((item) => item.sponsor_id)))
  const opportunityIds = items.map((item) => item.id)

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

  const applicationStatusMap = new Map<string, string>()
  if (opportunityIds.length > 0) {
    const { data: applications } = await supabase
      .from('opportunity_applications')
      .select('opportunity_id, status')
      .eq('athlete_id', user.id)
      .in('opportunity_id', opportunityIds)

    for (const app of applications ?? []) {
      applicationStatusMap.set(app.opportunity_id, app.status)
    }
  }

  const hasFilters = Boolean(q || sport || location)

  return (
    <AppShell role={profile.role}>
      <section className="overflow-hidden rounded-2xl bg-slate-900 px-6 py-8 text-white shadow-sm sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
          Athlete Marketplace
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          Find Sponsorship Opportunities
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
          Browse open sponsorship opportunities published by brands and
          organizations looking to support sporting talent.
        </p>
      </section>

      <div className="mt-6">
        <MarketplaceFilters
          key={`${q}|${sport}|${location}`}
          basePath="/marketplace/opportunities"
          initialQuery={q}
          initialSport={sport}
          initialLocation={location}
          availableSports={availableSports}
        />
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700"
        >
          Unable to load sponsorship opportunities right now. Please refresh and
          try again.
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            {hasFilters
              ? 'No matching opportunities found'
              : 'No open opportunities available yet'}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            {hasFilters
              ? 'Try adjusting or clearing your search, sport, or location filters to see more open opportunities.'
              : 'Open sponsorship opportunities published by sponsors will appear here. Please check back soon.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {hasFilters && (
              <Link
                href="/marketplace/opportunities"
                className="inline-flex rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Clear Filters
              </Link>
            )}
            <Link
              href="/dashboard"
              className="inline-flex rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-6 flex items-center justify-between">
            <p className="text-sm text-slate-600">
              Showing <span className="font-semibold text-slate-900">{items.length}</span>{' '}
              open {items.length === 1 ? 'opportunity' : 'opportunities'}
              {hasFilters ? ' matching your filters' : ''}
            </p>
          </div>

          <div className="mt-4 grid gap-6 md:grid-cols-2">
            {items.map((item) => {
              const sponsor = sponsorMap.get(item.sponsor_id)
              const appStatus = applicationStatusMap.get(item.id)

              return (
                <article
                  key={item.id}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-teal-300 hover:shadow-md"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-inset ring-teal-200">
                      {item.sport}
                    </span>

                    <div className="flex items-center gap-2">
                      {appStatus && (
                        <StatusBadge status={appStatus} prefix="Applied" />
                      )}
                      <StatusBadge status={item.status} />
                    </div>
                  </div>

                  <h2 className="mt-4 text-xl font-bold tracking-tight text-slate-900">
                    <Link
                      href={`/marketplace/opportunities/${item.id}`}
                      className="transition hover:text-teal-700"
                    >
                      {item.title}
                    </Link>
                  </h2>

                  {sponsor?.company_name && (
                    <p className="mt-1 text-sm font-medium text-slate-700">
                      {sponsor.company_name}
                      {sponsor.industry ? (
                        <span className="font-normal text-slate-500">
                          {' '}
                          · {sponsor.industry}
                        </span>
                      ) : null}
                    </p>
                  )}

                  <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">
                    {item.description}
                  </p>

                  <dl className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Sponsorship Budget
                      </dt>
                      <dd className="mt-1 text-sm font-semibold text-teal-800">
                        {formatBudgetRange(
                          item.budget_min,
                          item.budget_max,
                          item.currency
                        )}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Location
                      </dt>
                      <dd className="mt-1 text-sm text-slate-800">
                        {item.location || 'Remote / Not specified'}
                      </dd>
                    </div>
                  </dl>

                  {item.requirements && (
                    <div className="mt-3 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Requirements
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-700">
                        {item.requirements}
                      </p>
                    </div>
                  )}

                  <div className="mt-auto pt-5">
                    <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
                      <p className="text-xs text-slate-500">
                        Published {formatDate(item.created_at)}
                      </p>
                      <Link
                        href={`/marketplace/opportunities/${item.id}`}
                        className="inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                      >
                        {appStatus ? 'View Details' : 'View & Apply'}
                      </Link>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}
    </AppShell>
  )
}

export default function MarketplaceOpportunitiesPage({
  searchParams,
}: {
  searchParams: PageSearchParams
}) {
  return (
    <Suspense fallback={<MarketplaceOpportunitiesLoading />}>
      <OpportunitiesContent searchParams={searchParams} />
    </Suspense>
  )
}

function MarketplaceOpportunitiesLoading() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl animate-pulse space-y-6">
        <div className="h-36 rounded-2xl bg-slate-200" />
        <div className="h-20 rounded-2xl bg-slate-200" />
        <div className="grid gap-6 md:grid-cols-2">
          <div className="h-64 rounded-2xl bg-slate-200" />
          <div className="h-64 rounded-2xl bg-slate-200" />
        </div>
      </div>
    </div>
  )
}
