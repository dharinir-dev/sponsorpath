import Link from 'next/link'
import type { AthleteAnalytics, SponsorAnalytics } from '@/lib/types'

type StatTone = 'slate' | 'teal' | 'amber' | 'red'

type StatCardProps = {
  label: string
  value: number
  href?: string
  tone?: StatTone
  helper?: string
}

const TONE_CLASSES: Record<StatTone, { accent: string; value: string; dot: string }> = {
  slate: {
    accent: 'hover:border-slate-300',
    value: 'text-slate-900',
    dot: 'bg-slate-400',
  },
  teal: {
    accent: 'hover:border-teal-300',
    value: 'text-teal-700',
    dot: 'bg-teal-500',
  },
  amber: {
    accent: 'hover:border-amber-300',
    value: 'text-amber-700',
    dot: 'bg-amber-500',
  },
  red: {
    accent: 'hover:border-red-300',
    value: 'text-red-700',
    dot: 'bg-red-500',
  },
}

function StatCard({
  label,
  value,
  href,
  tone = 'slate',
  helper,
}: StatCardProps) {
  const styles = TONE_CLASSES[tone]
  const content = (
    <>
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className={`h-2 w-2 shrink-0 rounded-full ${styles.dot}`}
        />
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
          {label}
        </p>
      </div>
      <p className={`mt-2.5 text-2xl font-bold tracking-tight sm:text-3xl ${styles.value}`}>
        {value.toLocaleString('en-IN')}
      </p>
      {helper && (
        <p className="mt-1 text-xs text-slate-500">{helper}</p>
      )}
    </>
  )

  const baseClass = `block rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition sm:p-5 ${styles.accent}`

  if (href) {
    return (
      <Link href={href} className={`${baseClass} hover:shadow`}>
        {content}
      </Link>
    )
  }

  return <div className={baseClass}>{content}</div>
}

type BreakdownSegment = {
  label: string
  count: number
  barClass: string
  dotClass: string
}

function StatusBreakdownBar({
  title,
  total,
  segments,
  remainderLabel = 'Other',
}: {
  title: string
  total: number
  segments: BreakdownSegment[]
  remainderLabel?: string
}) {
  if (total <= 0) return null

  const activeSegments = segments.filter((segment) => segment.count > 0)
  const remainder = total - activeSegments.reduce((sum, s) => sum + s.count, 0)
  const displaySegments: BreakdownSegment[] =
    remainder > 0
      ? [
          ...activeSegments,
          {
            label: remainderLabel,
            count: remainder,
            barClass: 'bg-slate-300',
            dotClass: 'bg-slate-300',
          },
        ]
      : activeSegments

  return (
    <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        <span className="text-xs font-medium text-slate-500">
          {total.toLocaleString('en-IN')} total
        </span>
      </div>

      <div
        role="img"
        aria-label={`${title}: ${displaySegments
          .map((s) => `${s.label} ${s.count}`)
          .join(', ')}`}
        className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-slate-100"
      >
        {displaySegments.map((segment) => {
          const widthPercent = (segment.count / total) * 100
          return (
            <div
              key={segment.label}
              style={{ width: `${widthPercent}%` }}
              className={`${segment.barClass} transition-all`}
              title={`${segment.label}: ${segment.count} (${Math.round(widthPercent)}%)`}
            />
          )
        })}
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600">
        {displaySegments.map((segment) => {
          const pct = Math.round((segment.count / total) * 100)
          return (
            <li key={segment.label} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={`h-2.5 w-2.5 rounded-full ${segment.dotClass}`}
              />
              <span className="font-medium text-slate-700">{segment.label}:</span>
              <span>
                {segment.count.toLocaleString('en-IN')} ({pct}%)
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function AthleteAnalyticsSection({
  analytics,
  error,
}: {
  analytics: AthleteAnalytics | null
  error: string | null
}) {
  if (error || !analytics) {
    return (
      <section aria-labelledby="athlete-analytics-heading" className="mt-8">
        <h2
          id="athlete-analytics-heading"
          className="text-base font-semibold text-slate-900"
        >
          Activity Overview
        </h2>
        <div
          role="alert"
          className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
        >
          {error || 'Analytics are temporarily unavailable.'}
        </div>
      </section>
    )
  }

  const isEmpty =
    analytics.totalApplications === 0 && analytics.offersReceived === 0

  return (
    <section aria-labelledby="athlete-analytics-heading" className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="athlete-analytics-heading"
            className="text-base font-semibold text-slate-900"
          >
            Activity Overview
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Live counts of your sponsorship applications and received offers.
          </p>
        </div>

        <Link
          href="/marketplace/opportunities"
          className="text-xs font-semibold text-teal-700 transition hover:text-teal-800 hover:underline"
        >
          Browse Opportunities &rarr;
        </Link>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard
          label="Total Applications"
          value={analytics.totalApplications}
          href="/applications"
          tone="slate"
        />
        <StatCard
          label="Pending"
          value={analytics.pendingApplications}
          href="/applications?status=pending"
          tone="amber"
          helper="Applications"
        />
        <StatCard
          label="Accepted"
          value={analytics.acceptedApplications}
          href="/applications?status=accepted"
          tone="teal"
          helper="Applications"
        />
        <StatCard
          label="Rejected"
          value={analytics.rejectedApplications}
          href="/applications?status=rejected"
          tone="red"
          helper="Applications"
        />
        <StatCard
          label="Offers Received"
          value={analytics.offersReceived}
          href="/athlete/offers"
          tone="slate"
        />
        <StatCard
          label="Accepted Offers"
          value={analytics.acceptedOffers}
          href="/athlete/offers?status=accepted"
          tone="teal"
        />
      </div>

      {isEmpty ? (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center sm:flex sm:items-center sm:justify-between sm:text-left">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              No sponsorship activity yet
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              Explore open sponsorship opportunities to submit your first application.
            </p>
          </div>
          <Link
            href="/marketplace/opportunities"
            className="mt-3 inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 sm:mt-0 sm:shrink-0"
          >
            Find Sponsors
          </Link>
        </div>
      ) : (
        <StatusBreakdownBar
          title="Application Status Breakdown"
          total={analytics.totalApplications}
          remainderLabel="Withdrawn / Other"
          segments={[
            {
              label: 'Pending',
              count: analytics.pendingApplications,
              barClass: 'bg-amber-400',
              dotClass: 'bg-amber-400',
            },
            {
              label: 'Accepted',
              count: analytics.acceptedApplications,
              barClass: 'bg-teal-500',
              dotClass: 'bg-teal-500',
            },
            {
              label: 'Rejected',
              count: analytics.rejectedApplications,
              barClass: 'bg-red-400',
              dotClass: 'bg-red-400',
            },
          ]}
        />
      )}
    </section>
  )
}

export function SponsorAnalyticsSection({
  analytics,
  error,
}: {
  analytics: SponsorAnalytics | null
  error: string | null
}) {
  if (error || !analytics) {
    return (
      <section aria-labelledby="sponsor-analytics-heading" className="mt-8">
        <h2
          id="sponsor-analytics-heading"
          className="text-base font-semibold text-slate-900"
        >
          Sponsorship Overview
        </h2>
        <div
          role="alert"
          className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
        >
          {error || 'Analytics are temporarily unavailable.'}
        </div>
      </section>
    )
  }

  const isEmpty =
    analytics.totalOpportunities === 0 &&
    analytics.applicationsReceived === 0 &&
    analytics.offersSent === 0

  return (
    <section aria-labelledby="sponsor-analytics-heading" className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="sponsor-analytics-heading"
            className="text-base font-semibold text-slate-900"
          >
            Sponsorship Overview
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Live counts across your opportunities, received applications, and sent offers.
          </p>
        </div>

        <Link
          href="/sponsor/opportunities/new"
          className="text-xs font-semibold text-teal-700 transition hover:text-teal-800 hover:underline"
        >
          Create Opportunity &rarr;
        </Link>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          label="Total Opportunities"
          value={analytics.totalOpportunities}
          href="/sponsor/opportunities"
          tone="slate"
        />
        <StatCard
          label="Open Opportunities"
          value={analytics.openOpportunities}
          href="/sponsor/opportunities"
          tone="teal"
        />
        <StatCard
          label="Closed Opportunities"
          value={analytics.closedOpportunities}
          href="/sponsor/opportunities"
          tone="slate"
        />
        <StatCard
          label="Applications Received"
          value={analytics.applicationsReceived}
          href="/sponsor/applications"
          tone="slate"
        />
        <StatCard
          label="Pending Applications"
          value={analytics.pendingApplications}
          href="/sponsor/applications?status=pending"
          tone="amber"
        />
        <StatCard
          label="Accepted Applications"
          value={analytics.acceptedApplications}
          href="/sponsor/applications?status=accepted"
          tone="teal"
        />
        <StatCard
          label="Offers Sent"
          value={analytics.offersSent}
          href="/offers"
          tone="slate"
        />
        <StatCard
          label="Accepted Offers"
          value={analytics.acceptedOffers}
          href="/offers?status=accepted"
          tone="teal"
        />
      </div>

      {isEmpty ? (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center sm:flex sm:items-center sm:justify-between sm:text-left">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              No sponsorship activity yet
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              Publish your first opportunity or discover athletes to send a direct offer.
            </p>
          </div>
          <div className="mt-3 flex flex-wrap justify-center gap-2 sm:mt-0 sm:shrink-0">
            <Link
              href="/sponsor/opportunities/new"
              className="inline-flex items-center justify-center rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-700"
            >
              Create Opportunity
            </Link>
            <Link
              href="/athletes"
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50"
            >
              Discover Athletes
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <StatusBreakdownBar
            title="Opportunity Status"
            total={analytics.totalOpportunities}
            segments={[
              {
                label: 'Open',
                count: analytics.openOpportunities,
                barClass: 'bg-teal-500',
                dotClass: 'bg-teal-500',
              },
              {
                label: 'Closed',
                count: analytics.closedOpportunities,
                barClass: 'bg-slate-400',
                dotClass: 'bg-slate-400',
              },
            ]}
          />
          <StatusBreakdownBar
            title="Application Review Progress"
            total={analytics.applicationsReceived}
            remainderLabel="Rejected / Withdrawn"
            segments={[
              {
                label: 'Pending',
                count: analytics.pendingApplications,
                barClass: 'bg-amber-400',
                dotClass: 'bg-amber-400',
              },
              {
                label: 'Accepted',
                count: analytics.acceptedApplications,
                barClass: 'bg-teal-500',
                dotClass: 'bg-teal-500',
              },
            ]}
          />
        </div>
      )}
    </section>
  )
}
