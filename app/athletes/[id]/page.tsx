import { Suspense } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireRole } from '@/lib/auth'
import { AppShell } from '@/components/AppShell'
import { StatusBadge } from '@/components/StatusBadge'
import { WithdrawOfferButton } from '@/components/WithdrawOfferButton'
import { formatCurrencyAmount, formatDate } from '@/lib/format'
import { isValidUuid } from '@/lib/validation'
import type {
  AthleteProfileRow,
  ProfileRow,
  SponsorshipOfferRow,
  SponsorshipOpportunityRow,
} from '@/lib/types'
import { SendOfferForm } from './SendOfferForm'

export const metadata = {
  title: 'Athlete Profile',
}

type PageProps = {
  params: Promise<{ id: string }>
}

type PublicAthleteIdentity = Pick<ProfileRow, 'id' | 'role' | 'full_name' | 'city'>

type SponsorOpportunityOption = Pick<
  SponsorshipOpportunityRow,
  'id' | 'title' | 'status'
>

async function AthleteDetailsContent({ params }: PageProps) {
  const { supabase, user, profile } = await requireRole('sponsor')
  const { id } = await params

  if (!isValidUuid(id)) {
    notFound()
  }

  const athleteId = id.trim()

  const { data: athleteProfile, error: athleteError } = await supabase
    .from('athlete_profiles')
    .select(
      'user_id, sport, age_group, level, bio, funding_goal, verification_status'
    )
    .eq('user_id', athleteId)
    .maybeSingle<AthleteProfileRow>()

  if (athleteError) {
    return (
      <AppShell role={profile.role}>
        <div className="mb-6">
          <Link
            href="/athletes"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-teal-700"
          >
            <span aria-hidden="true">&larr;</span>
            Back to Athletes
          </Link>
        </div>

        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700"
        >
          <p className="font-semibold">Unable to load athlete profile</p>
          <p className="mt-1">
            Something went wrong while fetching this athlete&apos;s profile.
            Please refresh the page and try again.
          </p>
        </div>
      </AppShell>
    )
  }

  if (!athleteProfile) {
    notFound()
  }

  const [identityResult, sponsorOpportunitiesResult, existingOffersResult] =
    await Promise.all([
      supabase
        .from('profiles')
        .select('id, role, full_name, city')
        .eq('id', athleteId)
        .maybeSingle<PublicAthleteIdentity>(),
      supabase
        .from('sponsorship_opportunities')
        .select('id, title, status')
        .eq('sponsor_id', user.id)
        .order('created_at', { ascending: false })
        .returns<SponsorOpportunityOption[]>(),
      supabase
        .from('sponsorship_offers')
        .select(
          'id, sponsor_id, athlete_id, opportunity_id, title, message, amount, currency, status, created_at, updated_at'
        )
        .eq('sponsor_id', user.id)
        .eq('athlete_id', athleteId)
        .order('created_at', { ascending: false })
        .returns<SponsorshipOfferRow[]>(),
    ])

  const identity = identityResult.error ? null : identityResult.data

  if (identity && identity.role && identity.role !== 'athlete') {
    notFound()
  }

  const sponsorOpportunities = sponsorOpportunitiesResult.error
    ? []
    : (sponsorOpportunitiesResult.data ?? [])

  const existingOffers = existingOffersResult.error
    ? []
    : (existingOffersResult.data ?? [])

  const displayName = identity?.full_name || 'Verified Athlete'

  return (
    <AppShell role={profile.role}>
      <nav aria-label="Breadcrumb" className="mb-6">
        <Link
          href="/athletes"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-teal-700"
        >
          <span aria-hidden="true">&larr;</span>
          Back to Athletes
        </Link>
      </nav>

      <section className="overflow-hidden rounded-2xl bg-slate-900 px-6 py-8 text-white shadow-sm sm:px-8">
        <div className="flex flex-wrap items-center gap-2.5">
          {athleteProfile.sport && (
            <span className="rounded-full bg-teal-400/15 px-3 py-1 text-xs font-semibold text-teal-200 ring-1 ring-inset ring-teal-300/30">
              {athleteProfile.sport}
            </span>
          )}
          <StatusBadge status={athleteProfile.verification_status} />
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
          {displayName}
        </h1>

        <p className="mt-2 text-sm text-slate-300">
          {identity?.city || 'City not specified'}
          {athleteProfile.level ? ` · ${athleteProfile.level} Level` : ''}
        </p>

        <div className="mt-6 grid gap-4 border-t border-slate-700/80 pt-6 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Sport
            </p>
            <p className="mt-1 text-sm font-semibold text-white">
              {athleteProfile.sport || 'Not specified'}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Competition Level
            </p>
            <p className="mt-1 text-sm font-semibold text-white">
              {athleteProfile.level || 'Not specified'}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Age Group
            </p>
            <p className="mt-1 text-sm font-semibold text-white">
              {athleteProfile.age_group || 'Not specified'}
            </p>
          </div>
        </div>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Athlete Bio
            </h2>
            {athleteProfile.bio && athleteProfile.bio.trim() !== '' ? (
              <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-700">
                {athleteProfile.bio}
              </p>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                This athlete has not added a bio yet.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-teal-100 bg-teal-50/60 p-6 shadow-sm">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Funding Goal
            </h2>
            {athleteProfile.funding_goal !== null &&
            String(athleteProfile.funding_goal).trim() !== '' ? (
              <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-800">
                {String(athleteProfile.funding_goal)}
              </p>
            ) : (
              <p className="mt-3 text-sm text-slate-600">
                No funding goal specified yet.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Profile Summary
            </h2>

            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Name
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-slate-900">
                  {displayName}
                </dd>
              </div>

              <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  City
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-slate-900">
                  {identity?.city || 'Not specified'}
                </dd>
              </div>

              <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Sport
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-slate-900">
                  {athleteProfile.sport || 'Not specified'}
                </dd>
              </div>

              <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Verification Status
                </dt>
                <dd className="mt-1.5">
                  <StatusBadge status={athleteProfile.verification_status} />
                </dd>
              </div>
            </dl>
          </section>

          {existingOffers.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold tracking-tight text-slate-900">
                  Your Previous Offers
                </h2>
                <Link
                  href="/offers"
                  className="text-sm font-semibold text-teal-700 transition hover:text-teal-800"
                >
                  View all sent offers &rarr;
                </Link>
              </div>

              <div className="mt-4 space-y-3">
                {existingOffers.map((offer) => (
                  <div
                    key={offer.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-slate-900">
                            {offer.title}
                          </p>
                          <StatusBadge status={offer.status} />
                        </div>
                        <p className="mt-1 text-sm font-semibold text-teal-800">
                          {formatCurrencyAmount(offer.amount, offer.currency)}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Sent {formatDate(offer.created_at)}
                        </p>
                      </div>

                      {offer.status.toLowerCase() === 'pending' && (
                        <WithdrawOfferButton
                          offerId={offer.id}
                          offerTitle={offer.title}
                          buttonLabel="Withdraw"
                        />
                      )}
                    </div>

                    {offer.message && offer.message.trim() !== '' && (
                      <p className="mt-2 whitespace-pre-line text-xs leading-5 text-slate-700">
                        {offer.message}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="lg:col-span-1">
          <section className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Send Sponsorship Offer
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-slate-600">
              Propose a sponsorship directly to {displayName}. They will review
              the offer amount and message from their account.
            </p>

            <div className="mt-5">
              <SendOfferForm
                athleteId={athleteProfile.user_id}
                opportunities={sponsorOpportunities}
              />
            </div>
          </section>
        </aside>
      </div>
    </AppShell>
  )
}

export default function AthleteDetailsPage({ params }: PageProps) {
  return (
    <Suspense fallback={<AthleteDetailsSkeleton />}>
      <AthleteDetailsContent params={params} />
    </Suspense>
  )
}

function AthleteDetailsSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl animate-pulse space-y-6">
        <div className="h-5 w-36 rounded bg-slate-200" />
        <div className="h-56 rounded-2xl bg-slate-200" />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="h-44 rounded-2xl bg-slate-200" />
            <div className="h-32 rounded-2xl bg-slate-200" />
            <div className="h-48 rounded-2xl bg-slate-200" />
          </div>
          <div className="h-96 rounded-2xl bg-slate-200" />
        </div>
      </div>
    </div>
  )
}
