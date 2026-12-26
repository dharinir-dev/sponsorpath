import Link from 'next/link'
import { SponsorPathLogo } from '@/components/SponsorPathLogo'

export default function SponsorOpportunityNotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
      <div className="mb-6">
        <SponsorPathLogo href="/dashboard" />
      </div>

      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200">
          404 Not Found
        </span>

        <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900">
          Opportunity not found
        </h1>

        <p className="mt-2 text-sm leading-6 text-slate-600">
          This opportunity doesn&apos;t exist or you do not have permission to
          edit it.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            href="/sponsor/opportunities"
            className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            My Opportunities
          </Link>
          <Link
            href="/sponsor/opportunities/new"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Create Opportunity
          </Link>
        </div>
      </div>
    </main>
  )
}
