import { Suspense } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireRole } from '@/lib/auth'
import { AppShell } from '@/components/AppShell'
import { StatusBadge } from '@/components/StatusBadge'
import { WithdrawApplicationButton } from '@/components/WithdrawApplicationButton'
import { formatBudgetRange, formatDate } from '@/lib/format'
import { isValidUuid } from '@/lib/validation'
import type {
  OpportunityApplicationRow,
  SponsorPublicSummary,
  SponsorshipOpportunityRow,
} from '@/lib/types'
import { ApplyForm } from './ApplyForm'

export const metadata = {
  title: 'Opportunity Details',
}

type PageProps = {
  params: Promise<{ id: string }>
}

async function OpportunityDetailsContent({ params }: PageProps) {
  const { supabase, user, profile } = await requireRole('athlete')
  const { id } = await params

  if (!isValidUuid(id)) {
    notFound()
  }

  const opportunityId = id.trim()

  const { data: opportunity, error: opportunityError } = await supabase
    .from('sponsorship_opportunities')
    .select(
      'id, sponsor_id, title, description, sport, location, budget_min, budget_max, currency, requirements, status, created_at, updated_at'
    )
    .eq('id', opportunityId)
    .maybeSingle<SponsorshipOpportunityRow>()

  if (opportunityError) {
    return (
      <AppShell role={profile.role}>
        <div className="mb-6">
          <Link
            href="/marketplace/opportunities"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-teal-700"
          >
            <span aria-hidden="true">&larr;</span>
            Back to Opportunities
          </Link>
        </div>

        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700"
        >
          <p className="font-semibold">Unable to load opportunity details</p>
          <p className="mt-1">
            Something went wrong while fetching this sponsorship opportunity.
            Please refresh the page and try again.
          </p>
        </div>
      </AppShell>
    )
  }

  if (!opportunity) {
    notFound()
  }

  const [sponsorResult, applicationResult] = await Promise.all([
    supabase
      .from('sponsor_profiles')
      .select('user_id, company_name, industry')
      .eq('user_id', opportunity.sponsor_id)
      .maybeSingle<SponsorPublicSummary>(),
    supabase
      .from('opportunity_applications')
      .select('id, opportunity_id, athlete_id, message, status, created_at, updated_at')
      .eq('opportunity_id', opportunity.id)
      .eq('athlete_id', user.id)
      .maybeSingle<OpportunityApplicationRow>(),
  ])

  const sponsor = sponsorResult.error ? null : sponsorResult.data
  const existingApplication = applicationResult.error ? null : applicationResult.data
  const applicationCheckError = Boolean(applicationResult.error)
  const isOpen = opportunity.status === 'open'

  return (
    <AppShell role={profile.role}>
      <nav aria-label="Breadcrumb" className="mb-6">
        <Link
          href="/marketplace/opportunities"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-teal-700"
        >
          <span aria-hidden="true">&larr;</span>
          Back to Opportunities
        </Link>
      </nav>

      <section className="overflow-hidden rounded-2xl bg-slate-900 px-6 py-8 text-white shadow-sm sm:px-8">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-full bg-teal-400/15 px-3 py-1 text-xs font-semibold text-teal-200 ring-1 ring-inset ring-teal-300/30">
            {opportunity.sport}
          </span>
          <StatusBadge status={opportunity.status} />
          {existingApplication && (
            <StatusBadge status={existingApplication.status} prefix="Application" />
          )}
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
          {opportunity.title}
        </h1>

        <p className="mt-2 text-sm text-slate-300">
          {sponsor?.company_name ? (
            <>
              Posted by{' '}
              <span className="font-semibold text-white">
                {sponsor.company_name}
              </span>
              {sponsor.industry ? ` · ${sponsor.industry}` : ''}
            </>
          ) : (
            'Sponsor details unavailable'
          )}
        </p>

        <div className="mt-6 grid gap-4 border-t border-slate-700/80 pt-6 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Sponsorship Budget
            </p>
            <p className="mt-1 text-lg font-semibold text-teal-300">
              {formatBudgetRange(
                opportunity.budget_min,
                opportunity.budget_max,
                opportunity.currency
              )}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Location
            </p>
            <p className="mt-1 text-sm font-medium text-white">
              {opportunity.location || 'Remote / Not specified'}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Published
            </p>
            <p className="mt-1 text-sm font-medium text-white">
              {formatDate(opportunity.created_at)}
            </p>
          </div>
        </div>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Opportunity Overview
            </h2>
            <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-700">
              {opportunity.description}
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Requirements
            </h2>
            {opportunity.requirements && opportunity.requirements.trim() !== '' ? (
              <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-700">
                {opportunity.requirements}
              </p>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                No specific requirements were listed for this opportunity.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Key Details & Sponsor
            </h2>

            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Sponsor
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-slate-900">
                  {sponsor?.company_name || 'Not specified'}
                </dd>
              </div>

              <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Industry
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-slate-900">
                  {sponsor?.industry || 'Not specified'}
                </dd>
              </div>

              <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Sport
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-slate-900">
                  {opportunity.sport}
                </dd>
              </div>

              <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Location
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-slate-900">
                  {opportunity.location || 'Remote / Not specified'}
                </dd>
              </div>

              <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Status
                </dt>
                <dd className="mt-1.5">
                  <StatusBadge status={opportunity.status} />
                </dd>
              </div>

              <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Last Updated
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-slate-900">
                  {formatDate(opportunity.updated_at)}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        <aside className="lg:col-span-1">
          <section className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Your Application
            </h2>

            {applicationCheckError ? (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                Unable to check your application status right now. Please
                refresh and try again.
              </div>
            ) : existingApplication ? (
              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Current Status
                  </span>
                  <StatusBadge status={existingApplication.status} />
                </div>

                <dl className="space-y-3 text-sm">
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Submitted On
                    </dt>
                    <dd className="mt-1 font-medium text-slate-900">
                      {formatDate(existingApplication.created_at)}
                    </dd>
                  </div>

                  {existingApplication.message &&
                  existingApplication.message.trim() !== '' ? (
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Your Message
                      </dt>
                      <dd className="mt-1.5 whitespace-pre-line rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-6 text-slate-700">
                        {existingApplication.message}
                      </dd>
                    </div>
                  ) : (
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Your Message
                      </dt>
                      <dd className="mt-1 text-slate-500">
                        No message was included.
                      </dd>
                    </div>
                  )}
                </dl>

                <div className="flex flex-col gap-2.5 border-t border-slate-100 pt-4">
                  <Link
                    href="/applications"
                    className="inline-flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                  >
                    View My Applications
                  </Link>

                  {existingApplication.status === 'pending' && (
                    <WithdrawApplicationButton
                      applicationId={existingApplication.id}
                      opportunityTitle={opportunity.title}
                      className="w-full"
                    />
                  )}
                </div>
              </div>
            ) : isOpen ? (
              <div className="mt-4">
                <p className="mb-4 text-sm leading-6 text-slate-600">
                  This opportunity is currently open. Submit your application
                  below for the sponsor to review.
                </p>
                <ApplyForm opportunityId={opportunity.id} />
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                <p className="font-semibold text-slate-900">
                  Applications Closed
                </p>
                <p className="mt-1 leading-6 text-slate-600">
                  This sponsorship opportunity is currently closed and is no
                  longer accepting new applications.
                </p>
                <Link
                  href="/marketplace/opportunities"
                  className="mt-4 inline-flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  Browse Open Opportunities
                </Link>
              </div>
            )}
          </section>
        </aside>
      </div>
    </AppShell>
  )
}

export default function OpportunityDetailsPage({ params }: PageProps) {
  return (
    <Suspense fallback={<OpportunityDetailsSkeleton />}>
      <OpportunityDetailsContent params={params} />
    </Suspense>
  )
}

function OpportunityDetailsSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl animate-pulse space-y-6">
        <div className="h-5 w-40 rounded bg-slate-200" />
        <div className="h-56 rounded-2xl bg-slate-200" />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="h-44 rounded-2xl bg-slate-200" />
            <div className="h-40 rounded-2xl bg-slate-200" />
            <div className="h-52 rounded-2xl bg-slate-200" />
          </div>
          <div className="h-80 rounded-2xl bg-slate-200" />
        </div>
      </div>
    </div>
  )
}
