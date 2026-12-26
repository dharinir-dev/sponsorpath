import { Suspense } from 'react'
import Link from 'next/link'
import { requireRole } from '@/lib/auth'
import { AppShell } from '@/components/AppShell'
import { StatusBadge } from '@/components/StatusBadge'
import { OpportunityActions } from '@/components/OpportunityActions'
import { formatBudgetRange, formatDate } from '@/lib/format'
import type { SponsorshipOpportunityRow } from '@/lib/types'

export const metadata = {
  title: 'My Opportunities',
}

async function SponsorOpportunitiesContent() {
  const { supabase, user, profile } = await requireRole('sponsor')

  const { data: opportunities, error: opportunitiesError } = await supabase
    .from('sponsorship_opportunities')
    .select(
      'id, sponsor_id, title, description, sport, location, budget_min, budget_max, currency, requirements, status, created_at, updated_at'
    )
    .eq('sponsor_id', user.id)
    .order('created_at', { ascending: false })
    .returns<SponsorshipOpportunityRow[]>()

  const items = opportunities ?? []
  const opportunityIds = items.map((item) => item.id)

  const applicationCounts = new Map<string, number>()
  let countLookupFailed = false

  if (!opportunitiesError && opportunityIds.length > 0) {
    const { data: appRows, error: countError } = await supabase
      .from('opportunity_applications')
      .select('opportunity_id')
      .in('opportunity_id', opportunityIds)

    if (countError) {
      countLookupFailed = true
    } else {
      for (const row of appRows ?? []) {
        applicationCounts.set(
          row.opportunity_id,
          (applicationCounts.get(row.opportunity_id) ?? 0) + 1
        )
      }
    }
  }

  return (
    <AppShell role={profile.role}>
      <section className="overflow-hidden rounded-2xl bg-slate-900 px-6 py-8 text-white shadow-sm sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
              Sponsor Opportunities
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              My Opportunities
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
              Publish, edit, close, reopen, or remove the sponsorship
              opportunities you offer to athletes.
            </p>
          </div>

          <Link
            href="/sponsor/opportunities/new"
            className="inline-flex w-fit items-center justify-center rounded-lg bg-teal-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-teal-400"
          >
            Create Opportunity
          </Link>
        </div>
      </section>

      {opportunitiesError ? (
        <div
          role="alert"
          className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700"
        >
          Unable to load your sponsorship opportunities right now. Please
          refresh and try again.
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            No opportunities created yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Publish your first sponsorship opportunity so athletes can discover
            and apply to work with your organization.
          </p>
          <Link
            href="/sponsor/opportunities/new"
            className="mt-6 inline-flex rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700"
          >
            Create Opportunity
          </Link>
        </div>
      ) : (
        <>
          {countLookupFailed && (
            <div
              role="alert"
              className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
            >
              Application counts could not be loaded right now. Opportunity
              details and management controls are still available below.
            </div>
          )}

          <p className="mt-6 text-sm text-slate-600">
            Showing{' '}
            <span className="font-semibold text-slate-900">{items.length}</span>{' '}
            {items.length === 1 ? 'opportunity' : 'opportunities'}
          </p>

          <div className="mt-4 space-y-4">
            {items.map((item) => {
              const appCount = countLookupFailed
                ? null
                : (applicationCounts.get(item.id) ?? 0)

              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-teal-300"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-inset ring-teal-200">
                          {item.sport}
                        </span>
                        <StatusBadge status={item.status} />
                      </div>

                      <h2 className="mt-3 text-xl font-bold tracking-tight text-slate-900">
                        <Link
                          href={`/sponsor/opportunities/${item.id}/edit`}
                          className="transition hover:text-teal-700"
                        >
                          {item.title}
                        </Link>
                      </h2>

                      <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-600">
                        {item.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                      <Link
                        href={`/sponsor/opportunities/${item.id}/edit`}
                        className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                      >
                        Edit
                      </Link>
                      <OpportunityActions
                        opportunityId={item.id}
                        opportunityTitle={item.title}
                        status={item.status}
                        applicationCount={appCount}
                      />
                    </div>
                  </div>

                  <dl className="mt-5 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Budget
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
                      <dd className="mt-1 text-sm font-medium text-slate-800">
                        {item.location || 'Remote / Not specified'}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Applications
                      </dt>
                      <dd className="mt-1 text-sm font-semibold text-slate-900">
                        {appCount === null ? (
                          <span className="text-slate-400">Unavailable</span>
                        ) : (
                          <Link
                            href="/sponsor/applications"
                            className="transition hover:text-teal-700 hover:underline"
                          >
                            {appCount}{' '}
                            {appCount === 1 ? 'application' : 'applications'}
                          </Link>
                        )}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Published
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-slate-800">
                        {formatDate(item.created_at)}
                      </dd>
                    </div>
                  </dl>
                </article>
              )
            })}
          </div>
        </>
      )}
    </AppShell>
  )
}

export default function SponsorOpportunitiesPage() {
  return (
    <Suspense fallback={<SponsorOpportunitiesSkeleton />}>
      <SponsorOpportunitiesContent />
    </Suspense>
  )
}

function SponsorOpportunitiesSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl animate-pulse space-y-6">
        <div className="h-36 rounded-2xl bg-slate-200" />
        <div className="space-y-4">
          <div className="h-44 rounded-2xl bg-slate-200" />
          <div className="h-44 rounded-2xl bg-slate-200" />
        </div>
      </div>
    </div>
  )
}
