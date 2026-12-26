import { Suspense } from 'react'
import Link from 'next/link'
import { requireRole } from '@/lib/auth'
import { AppShell } from '@/components/AppShell'
import { StatusBadge } from '@/components/StatusBadge'
import { WithdrawOfferButton } from '@/components/WithdrawOfferButton'
import { formatCurrencyAmount, formatDate } from '@/lib/format'
import { ALLOWED_OFFER_STATUSES, isOfferStatus } from '@/lib/validation'
import type {
  AthleteProfileRow,
  OfferStatus,
  ProfileRow,
  SponsorshipOfferRow,
  SponsorshipOpportunityRow,
} from '@/lib/types'

export const metadata = {
  title: 'Sent Sponsorship Offers',
}

type PageSearchParams = Promise<{ [key: string]: string | string[] | undefined }>

type StatusFilter = 'all' | OfferStatus

type PublicAthleteIdentity = Pick<ProfileRow, 'id' | 'full_name' | 'city'>
type AthleteSportSummary = Pick<AthleteProfileRow, 'user_id' | 'sport' | 'level'>
type OpportunityTitleSummary = Pick<SponsorshipOpportunityRow, 'id' | 'title'>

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

async function SponsorOffersContent({
  searchParams,
}: {
  searchParams: PageSearchParams
}) {
  const { supabase, user, profile } = await requireRole('sponsor')
  const params = await searchParams
  const activeFilter = parseStatusFilter(params.status)

  const { data: offers, error: offersError } = await supabase
    .from('sponsorship_offers')
    .select(
      'id, sponsor_id, athlete_id, opportunity_id, title, message, amount, currency, status, created_at, updated_at'
    )
    .eq('sponsor_id', user.id)
    .order('created_at', { ascending: false })
    .returns<SponsorshipOfferRow[]>()

  const allOffers = offers ?? []
  const athleteIds = Array.from(new Set(allOffers.map((o) => o.athlete_id)))
  const opportunityIds = Array.from(
    new Set(
      allOffers
        .map((o) => o.opportunity_id)
        .filter((id): id is string => Boolean(id))
    )
  )

  const identityMap = new Map<string, PublicAthleteIdentity>()
  const athleteSportMap = new Map<string, AthleteSportSummary>()
  const opportunityTitleMap = new Map<string, OpportunityTitleSummary>()

  if (!offersError) {
    const lookups: Promise<void>[] = []

    if (athleteIds.length > 0) {
      lookups.push(
        (async () => {
          const { data } = await supabase
            .from('profiles')
            .select('id, full_name, city')
            .in('id', athleteIds)
            .returns<PublicAthleteIdentity[]>()

          for (const row of data ?? []) {
            identityMap.set(row.id, row)
          }
        })()
      )

      lookups.push(
        (async () => {
          const { data } = await supabase
            .from('athlete_profiles')
            .select('user_id, sport, level')
            .in('user_id', athleteIds)
            .returns<AthleteSportSummary[]>()

          for (const row of data ?? []) {
            athleteSportMap.set(row.user_id, row)
          }
        })()
      )
    }

    if (opportunityIds.length > 0) {
      lookups.push(
        (async () => {
          const { data } = await supabase
            .from('sponsorship_opportunities')
            .select('id, title')
            .in('id', opportunityIds)
            .returns<OpportunityTitleSummary[]>()

          for (const row of data ?? []) {
            opportunityTitleMap.set(row.id, row)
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
              Sponsor Offers
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              My Sent Offers
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
              Review sponsorship offers you have sent to athletes and withdraw
              pending offers when needed.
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
        aria-label="Filter offers by status"
        className="mt-6 flex flex-wrap gap-2"
      >
        {FILTER_OPTIONS.map((option) => {
          const isActive = activeFilter === option.value
          const href =
            option.value === 'all'
              ? '/offers'
              : `/offers?status=${option.value}`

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
            Something went wrong while retrieving your sent offers. Please
            refresh the page and try again.
          </p>
        </div>
      ) : filteredOffers.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            {activeFilter === 'all'
              ? 'No sponsorship offers sent yet'
              : `No ${activeFilter} offers`}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            {activeFilter === 'all'
              ? 'Browse verified athletes in the directory to send your first direct sponsorship offer.'
              : `You do not currently have any offers with the "${activeFilter}" status.`}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {activeFilter !== 'all' && (
              <Link
                href="/offers"
                className="inline-flex rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                View All Offers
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
              {filteredOffers.length}
            </span>{' '}
            {filteredOffers.length === 1 ? 'offer' : 'offers'}
            {activeFilter !== 'all' ? ` (${activeFilter})` : ''}
          </p>

          <div className="mt-4 space-y-4">
            {filteredOffers.map((offer) => {
              const identity = identityMap.get(offer.athlete_id)
              const sportInfo = athleteSportMap.get(offer.athlete_id)
              const linkedOpportunity = offer.opportunity_id
                ? opportunityTitleMap.get(offer.opportunity_id)
                : undefined
              const athleteName = identity?.full_name || 'Athlete'
              const isPending = offer.status.toLowerCase() === 'pending'

              return (
                <article
                  key={offer.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-teal-300"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {sportInfo?.sport && (
                          <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-inset ring-teal-200">
                            {sportInfo.sport}
                          </span>
                        )}
                        <StatusBadge status={offer.status} />
                      </div>

                      <h2 className="mt-3 text-xl font-bold tracking-tight text-slate-900">
                        {offer.title}
                      </h2>

                      <p className="mt-1 text-sm text-slate-600">
                        To{' '}
                        <Link
                          href={`/athletes/${offer.athlete_id}`}
                          className="font-semibold text-slate-800 transition hover:text-teal-700"
                        >
                          {athleteName}
                        </Link>
                        {identity?.city ? ` · ${identity.city}` : ''}
                      </p>

                      {linkedOpportunity && (
                        <p className="mt-1 text-xs text-slate-500">
                          Linked opportunity:{' '}
                          <span className="font-medium text-slate-700">
                            {linkedOpportunity.title}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
                      <Link
                        href={`/athletes/${offer.athlete_id}`}
                        className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                      >
                        View Athlete
                      </Link>

                      {isPending && (
                        <WithdrawOfferButton
                          offerId={offer.id}
                          offerTitle={offer.title}
                          buttonLabel="Withdraw"
                        />
                      )}
                    </div>
                  </div>

                  <dl className="mt-5 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Offer Amount
                      </dt>
                      <dd className="mt-1 text-sm font-semibold text-teal-800">
                        {formatCurrencyAmount(offer.amount, offer.currency)}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Sport
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-slate-800">
                        {sportInfo?.sport || 'Not available'}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Sent On
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-slate-800">
                        {formatDate(offer.created_at)}
                      </dd>
                    </div>
                  </dl>

                  {offer.message && offer.message.trim() !== '' && (
                    <div className="mt-4 rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-100">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Offer Message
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

export default function SponsorOffersPage({
  searchParams,
}: {
  searchParams: PageSearchParams
}) {
  return (
    <Suspense fallback={<OffersSkeleton />}>
      <SponsorOffersContent searchParams={searchParams} />
    </Suspense>
  )
}

function OffersSkeleton() {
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
