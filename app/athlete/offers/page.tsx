import { Suspense } from 'react'
import Link from 'next/link'
import { requireRole } from '@/lib/auth'
import { AppShell } from '@/components/AppShell'
import { StatusBadge } from '@/components/StatusBadge'
import { OfferResponseButtons } from '@/components/OfferResponseButtons'
import { formatCurrencyAmount, formatDate } from '@/lib/format'
import { ALLOWED_OFFER_STATUSES, isOfferStatus } from '@/lib/validation'
import type {
  OfferStatus,
  SponsorPublicSummary,
  SponsorshipOfferRow,
  SponsorshipOpportunityRow,
} from '@/lib/types'

export const metadata = {
  title: 'Received Sponsorship Offers',
}

type PageSearchParams = Promise<{ [key: string]: string | string[] | undefined }>

type StatusFilter = 'all' | OfferStatus

type OpportunitySummary = Pick<
  SponsorshipOpportunityRow,
  'id' | 'title' | 'sport' | 'status'
>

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
  return isOfferStatus(value) ? value : 'all'
}

async function AthleteOffersContent({
  searchParams,
}: {
  searchParams: PageSearchParams
}) {
  const { supabase, user, profile } = await requireRole('athlete')
  const params = await searchParams
  const activeFilter = parseStatusFilter(params.status)

  const { data: offers, error: offersError } = await supabase
    .from('sponsorship_offers')
    .select(
      'id, sponsor_id, athlete_id, opportunity_id, title, message, amount, currency, status, created_at, updated_at'
    )
    .eq('athlete_id', user.id)
    .order('created_at', { ascending: false })
    .returns<SponsorshipOfferRow[]>()

  const allOffers = offers ?? []
  const sponsorIds = Array.from(new Set(allOffers.map((o) => o.sponsor_id)))
  const opportunityIds = Array.from(
    new Set(
      allOffers
        .map((o) => o.opportunity_id)
        .filter((id): id is string => Boolean(id))
    )
  )

  // Separate queries without assuming FK relationship names.
  const sponsorMap = new Map<string, SponsorPublicSummary>()
  const opportunityMap = new Map<string, OpportunitySummary>()

  if (!offersError) {
    const lookups: Promise<void>[] = []

    if (sponsorIds.length > 0) {
      lookups.push(
        (async () => {
          const { data } = await supabase
            .from('sponsor_profiles')
            .select('user_id, company_name, industry')
            .in('user_id', sponsorIds)
            .returns<SponsorPublicSummary[]>()

          for (const s of data ?? []) {
            sponsorMap.set(s.user_id, s)
          }
        })()
      )
    }

    if (opportunityIds.length > 0) {
      lookups.push(
        (async () => {
          const { data } = await supabase
            .from('sponsorship_opportunities')
            .select('id, title, sport, status')
            .in('id', opportunityIds)
            .returns<OpportunitySummary[]>()

          for (const opp of data ?? []) {
            opportunityMap.set(opp.id, opp)
          }
        })()
      )
    }

    await Promise.all(lookups)
  }

  const statusCounts: Record<StatusFilter, number> = {
    all: allOffers.length,
    pending: 0,
    accepted: 0,
    rejected: 0,
    withdrawn: 0,
  }

  for (const offer of allOffers) {
    const normalized = offer.status.toLowerCase()
    if ((ALLOWED_OFFER_STATUSES as readonly string[]).includes(normalized)) {
      statusCounts[normalized as OfferStatus] += 1
    }
  }

  const filteredOffers =
    activeFilter === 'all'
      ? allOffers
      : allOffers.filter((offer) => offer.status.toLowerCase() === activeFilter)

  return (
    <AppShell role={profile.role}>
      <section className="overflow-hidden rounded-2xl bg-slate-900 px-6 py-8 text-white shadow-sm sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
              Athlete Offers
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Sponsorship Offers
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
              Review direct sponsorship offers sent to you by brands and respond
              to pending proposals.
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
        aria-label="Filter received offers by status"
        className="mt-6 flex flex-wrap gap-2"
      >
        {FILTER_OPTIONS.map((option) => {
          const isActive = activeFilter === option.value
          const href =
            option.value === 'all'
              ? '/athlete/offers'
              : `/athlete/offers?status=${option.value}`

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

      {offersError ? (
        <div
          role="alert"
          className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700"
        >
          <p className="font-semibold">Unable to load your sponsorship offers</p>
          <p className="mt-1">
            Something went wrong while retrieving your received offers. Please
            refresh the page and try again.
          </p>
        </div>
      ) : filteredOffers.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            {activeFilter === 'all'
              ? 'No sponsorship offers received yet'
              : `No ${activeFilter} offers`}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            {activeFilter === 'all'
              ? 'When sponsors send you direct offers, they will appear here for you to review and respond to.'
              : `You do not currently have any received offers with the "${activeFilter}" status.`}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {activeFilter !== 'all' && (
              <Link
                href="/athlete/offers"
                className="inline-flex rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                View All Offers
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
              {filteredOffers.length}
            </span>{' '}
            {filteredOffers.length === 1 ? 'offer' : 'offers'}
            {activeFilter !== 'all' ? ` (${activeFilter})` : ''}
          </p>

          <div className="mt-4 space-y-4">
            {filteredOffers.map((offer) => {
              const sponsor = sponsorMap.get(offer.sponsor_id)
              const linkedOpportunity = offer.opportunity_id
                ? opportunityMap.get(offer.opportunity_id)
                : undefined
              const isPending = offer.status.toLowerCase() === 'pending'
              const amountLabel = formatCurrencyAmount(
                offer.amount,
                offer.currency
              )

              return (
                <article
                  key={offer.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-teal-300"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {linkedOpportunity?.sport && (
                          <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-inset ring-teal-200">
                            {linkedOpportunity.sport}
                          </span>
                        )}
                        <StatusBadge status={offer.status} />
                      </div>

                      <h2 className="mt-3 text-xl font-bold tracking-tight text-slate-900">
                        {offer.title}
                      </h2>

                      <p className="mt-1 text-sm text-slate-600">
                        {sponsor?.company_name ? (
                          <>
                            From{' '}
                            <span className="font-semibold text-slate-800">
                              {sponsor.company_name}
                            </span>
                            {sponsor.industry ? ` · ${sponsor.industry}` : ''}
                          </>
                        ) : (
                          'Sponsor details unavailable'
                        )}
                      </p>

                      {linkedOpportunity && (
                        <p className="mt-1.5 text-xs text-slate-500">
                          Linked opportunity:{' '}
                          <Link
                            href={`/marketplace/opportunities/${linkedOpportunity.id}`}
                            className="font-medium text-teal-700 transition hover:text-teal-800 hover:underline"
                          >
                            {linkedOpportunity.title}
                          </Link>
                        </p>
                      )}
                    </div>

                    {isPending && (
                      <div className="lg:shrink-0">
                        <OfferResponseButtons
                          offerId={offer.id}
                          offerTitle={offer.title}
                          amountLabel={amountLabel}
                        />
                      </div>
                    )}
                  </div>

                  <dl className="mt-5 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Offer Amount
                      </dt>
                      <dd className="mt-1 text-sm font-semibold text-teal-800">
                        {amountLabel}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Currency
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-slate-800">
                        {offer.currency}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Received On
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-slate-800">
                        {formatDate(offer.created_at)}
                      </dd>
                    </div>
                  </dl>

                  {offer.message && offer.message.trim() !== '' && (
                    <div className="mt-4 rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-100">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Sponsor Message
                      </p>
                      <p className="mt-1 whitespace-pre-line text-sm leading-6 text-slate-700">
                        {offer.message}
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

export default function AthleteOffersPage({
  searchParams,
}: {
  searchParams: PageSearchParams
}) {
  return (
    <Suspense fallback={<AthleteOffersSkeleton />}>
      <AthleteOffersContent searchParams={searchParams} />
    </Suspense>
  )
}

function AthleteOffersSkeleton() {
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
