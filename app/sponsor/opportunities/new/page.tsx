import { Suspense } from 'react'
import Link from 'next/link'
import { requireRole } from '@/lib/auth'
import { AppShell } from '@/components/AppShell'
import { OpportunityForm } from '@/components/OpportunityForm'

export const metadata = {
  title: 'Create Opportunity',
}

async function NewOpportunityContent() {
  const { profile } = await requireRole('sponsor')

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
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
          Sponsor Opportunities
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          Create Sponsorship Opportunity
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
          Publish an open sponsorship opportunity for athletes to discover and
          apply to. You can edit, close, or remove it at any time.
        </p>
      </section>

      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <OpportunityForm mode="create" />
      </section>
    </AppShell>
  )
}

export default function NewOpportunityPage() {
  return (
    <Suspense fallback={<NewOpportunitySkeleton />}>
      <NewOpportunityContent />
    </Suspense>
  )
}

function NewOpportunitySkeleton() {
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
