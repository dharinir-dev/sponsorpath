import { Suspense } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireRole } from '@/lib/auth'
import { AppShell } from '@/components/AppShell'
import { StatusBadge } from '@/components/StatusBadge'
import { OpportunityForm } from '@/components/OpportunityForm'
import { OpportunityActions } from '@/components/OpportunityActions'
import { normalizeCurrency } from '@/lib/format'
import { isValidUuid } from '@/lib/validation'
import type { SponsorshipOpportunityRow } from '@/lib/types'

export const metadata = {
  title: 'Edit Opportunity',
}

type PageProps = {
  params: Promise<{ id: string }>
}

async function EditOpportunityContent({ params }: PageProps) {
  const { supabase, user, profile } = await requireRole('sponsor')
  const { id } = await params

  if (!isValidUuid(id)) {
    notFound()
  }

  const opportunityId = id.trim()

  const { data: opportunity, error } = await supabase
    .from('sponsorship_opportunities')
    .select(
      'id, sponsor_id, title, description, sport, location, budget_min, budget_max, currency, requirements, status, created_at, updated_at'
    )
    .eq('id', opportunityId)
    .eq('sponsor_id', user.id)
    .maybeSingle<SponsorshipOpportunityRow>()

  if (error) {
    return (
      <AppShell role={profile.role}>
        <nav aria-label="Breadcrumb" className="mb-6">
          <Link
            href="/sponsor/opportunities"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-teal-700"
          >
            <span aria-hidden="true">&larr;</span>
            Back to My Opportunities
          </Link>
        </nav>

        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700"
        >
          Unable to load this opportunity right now. Please refresh and try
          again.
        </div>
      </AppShell>
    )
  }

  if (!opportunity) {
    notFound()
  }

  const { data: appRows, error: countError } = await supabase
    .from('opportunity_applications')
    .select('id')
    .eq('opportunity_id', opportunity.id)

  const applicationCount = countError ? null : (appRows ?? []).length

  return (
    <AppShell role={profile.role}>
      <nav aria-label="Breadcrumb" className="mb-6">
        <Link
          href="/sponsor/opportunities"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-teal-700"
        >
          <span aria-hidden="true">&larr;</span>
          Back to My Opportunities
        </Link>
      </nav>

      <section className="overflow-hidden rounded-2xl bg-slate-900 px-6 py-8 text-white shadow-sm sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-300">
                Edit Opportunity
              </span>
              <StatusBadge status={opportunity.status} />
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              {opportunity.title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
              Update opportunity details below or manage its open/closed status.
            </p>
          </div>

          <div className="shrink-0">
            <OpportunityActions
              opportunityId={opportunity.id}
              opportunityTitle={opportunity.title}
              status={opportunity.status}
              applicationCount={applicationCount}
            />
          </div>
        </div>
      </section>

      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <OpportunityForm
          mode="edit"
          initialValues={{
            id: opportunity.id,
            title: opportunity.title,
            description: opportunity.description,
            sport: opportunity.sport,
            location: opportunity.location ?? '',
            budget_min:
              opportunity.budget_min !== null &&
              opportunity.budget_min !== undefined
                ? String(opportunity.budget_min)
                : '',
            budget_max:
              opportunity.budget_max !== null &&
              opportunity.budget_max !== undefined
                ? String(opportunity.budget_max)
                : '',
            currency: normalizeCurrency(opportunity.currency),
            requirements: opportunity.requirements ?? '',
          }}
        />
      </section>
    </AppShell>
  )
}

export default function EditOpportunityPage({ params }: PageProps) {
  return (
    <Suspense fallback={<EditOpportunitySkeleton />}>
      <EditOpportunityContent params={params} />
    </Suspense>
  )
}

function EditOpportunitySkeleton() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl animate-pulse space-y-6">
        <div className="h-5 w-44 rounded bg-slate-200" />
        <div className="h-36 rounded-2xl bg-slate-200" />
        <div className="h-96 rounded-2xl bg-slate-200" />
      </div>
    </div>
  )
}
