import { Suspense } from 'react'
import Link from 'next/link'
import { requireRole } from '@/lib/auth'
import { AppShell } from '@/components/AppShell'
import { StatusBadge } from '@/components/StatusBadge'
import { AthleteFilters } from '@/components/AthleteFilters'
import { escapeLikePattern, sanitizeSearchInput } from '@/lib/validation'
import type { AthleteProfileRow, ProfileRow } from '@/lib/types'

export const metadata = {
  title: 'Discover Athletes',
}

type PageSearchParams = Promise<{ [key: string]: string | string[] | undefined }>

type PublicAthleteIdentity = Pick<ProfileRow, 'id' | 'full_name' | 'city'>

async function AthletesDirectoryContent({
  searchParams,
}: {
  searchParams: PageSearchParams
}) {
  const { supabase, profile } = await requireRole('sponsor')

  const params = await searchParams
  const q = sanitizeSearchInput(params.q)
  const sport = sanitizeSearchInput(params.sport, 60)
  const location = sanitizeSearchInput(params.location, 80)

  // Fetch sports list from verified athletes visible under RLS.
  const { data: sportsRows } = await supabase
    .from('athlete_profiles')
    .select('sport')
    .eq('verification_status', 'verified')

  const availableSports = Array.from(
    new Set(
      (sportsRows ?? [])
        .map((row) => (row.sport ?? '').trim())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b))

  if (
    sport &&
    !availableSports.some((s) => s.toLowerCase() === sport.toLowerCase())
  ) {
    availableSports.unshift(sport)
  }

  let athleteQuery = supabase
    .from('athlete_profiles')
    .select(
      'user_id, sport, age_group, level, bio, funding_goal, verification_status'
    )
    .eq('verification_status', 'verified')

  if (sport) {
    athleteQuery = athleteQuery.ilike('sport', `%${escapeLikePattern(sport)}%`)
  }

  const { data: athleteRows, error: athletesError } =
    await athleteQuery.returns<AthleteProfileRow[]>()

  const verifiedAthletes = athleteRows ?? []
  const athleteIds = verifiedAthletes.map((a) => a.user_id)

  // Query public profile fields separately without assuming FK relationships.
  const identityMap = new Map<string, PublicAthleteIdentity>()
  if (!athletesError && athleteIds.length > 0) {
    const { data: identities } = await supabase
      .from('profiles')
      .select('id, full_name, city')
      .in('id', athleteIds)
      .returns<PublicAthleteIdentity[]>()

    for (const identity of identities ?? []) {
      identityMap.set(identity.id, identity)
    }
  }

  const queryLower = q.toLowerCase()
  const locationLower = location.toLowerCase()

  const filteredAthletes = verifiedAthletes.filter((athlete) => {
    const identity = identityMap.get(athlete.user_id)

    if (locationLower) {
      const city = (identity?.city ?? '').toLowerCase()
      if (!city.includes(locationLower)) {
        return false
      }
    }

    if (queryLower) {
      const haystack = [
        identity?.full_name ?? '',
        athlete.sport ?? '',
        athlete.level ?? '',
        athlete.age_group ?? '',
        athlete.bio ?? '',
      ]
        .join(' ')
        .toLowerCase()

      if (!haystack.includes(queryLower)) {
        return false
      }
    }

    return true
  })

  filteredAthletes.sort((a, b) => {
    const nameA = (identityMap.get(a.user_id)?.full_name ?? '').toLowerCase()
    const nameB = (identityMap.get(b.user_id)?.full_name ?? '').toLowerCase()
    if (nameA && nameB) return nameA.localeCompare(nameB)
    if (nameA) return -1
    if (nameB) return 1
    return (a.sport ?? '').localeCompare(b.sport ?? '')
  })

  const hasFilters = Boolean(q || sport || location)

  return (
    <AppShell role={profile.role}>
      <section className="overflow-hidden rounded-2xl bg-slate-900 px-6 py-8 text-white shadow-sm sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
              Sponsor Discovery
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Discover Verified Athletes
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
              Explore verified athletes looking for sponsorship support, filter
              by sport or location, and send direct offers.
            </p>
          </div>

          <Link
            href="/offers"
            className="inline-flex w-fit items-center justify-center rounded-lg bg-teal-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-teal-400"
          >
            View Sent Offers
          </Link>
        </div>
      </section>

      <div className="mt-6">
        <AthleteFilters
          key={`${q}|${sport}|${location}`}
          basePath="/athletes"
          initialQuery={q}
          initialSport={sport}
          initialLocation={location}
          availableSports={availableSports}
        />
      </div>

      {athletesError ? (
        <div
          role="alert"
          className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700"
        >
          Unable to load athletes right now. Please refresh and try again.
        </div>
      ) : filteredAthletes.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            {hasFilters
              ? 'No matching verified athletes found'
              : 'No verified athletes available yet'}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            {hasFilters
              ? 'Try adjusting or clearing your search, sport, or location filters to see more athletes.'
              : 'Verified athlete profiles will appear here once approved and visible under your account.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {hasFilters && (
              <Link
                href="/athletes"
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
              Showing{' '}
              <span className="font-semibold text-slate-900">
                {filteredAthletes.length}
              </span>{' '}
              verified{' '}
              {filteredAthletes.length === 1 ? 'athlete' : 'athletes'}
              {hasFilters ? ' matching your filters' : ''}
            </p>
          </div>

          <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredAthletes.map((athlete) => {
              const identity = identityMap.get(athlete.user_id)
              const displayName = identity?.full_name || 'Verified Athlete'

              return (
                <article
                  key={athlete.user_id}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-teal-300 hover:shadow-md"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-inset ring-teal-200">
                      {athlete.sport || 'Sport not specified'}
                    </span>
                    <StatusBadge status={athlete.verification_status} />
                  </div>

                  <h2 className="mt-4 text-xl font-bold tracking-tight text-slate-900">
                    <Link
                      href={`/athletes/${athlete.user_id}`}
                      className="transition hover:text-teal-700"
                    >
                      {displayName}
                    </Link>
                  </h2>

                  <p className="mt-1 text-sm text-slate-600">
                    {identity?.city || 'City not specified'}
                  </p>

                  {athlete.bio && athlete.bio.trim() !== '' && (
                    <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">
                      {athlete.bio}
                    </p>
                  )}

                  <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Level
                      </dt>
                      <dd className="mt-1 text-sm font-semibold text-slate-800">
                        {athlete.level || 'Not specified'}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Age Group
                      </dt>
                      <dd className="mt-1 text-sm font-semibold text-slate-800">
                        {athlete.age_group || 'Not specified'}
                      </dd>
                    </div>
                  </dl>

                  {athlete.funding_goal !== null &&
                    String(athlete.funding_goal).trim() !== '' && (
                      <div className="mt-3 rounded-xl bg-teal-50/70 p-3 ring-1 ring-teal-100">
                        <p className="text-xs font-medium uppercase tracking-wide text-teal-800">
                          Funding Goal
                        </p>
                        <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-800">
                          {String(athlete.funding_goal)}
                        </p>
                      </div>
                    )}

                  <div className="mt-auto pt-5">
                    <div className="border-t border-slate-100 pt-4">
                      <Link
                        href={`/athletes/${athlete.user_id}`}
                        className="inline-flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                      >
                        View Profile & Send Offer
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

export default function AthletesPage({
  searchParams,
}: {
  searchParams: PageSearchParams
}) {
  return (
    <Suspense fallback={<AthletesSkeleton />}>
      <AthletesDirectoryContent searchParams={searchParams} />
    </Suspense>
  )
}

function AthletesSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl animate-pulse space-y-6">
        <div className="h-36 rounded-2xl bg-slate-200" />
        <div className="h-20 rounded-2xl bg-slate-200" />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <div className="h-64 rounded-2xl bg-slate-200" />
          <div className="h-64 rounded-2xl bg-slate-200" />
          <div className="h-64 rounded-2xl bg-slate-200" />
        </div>
      </div>
    </div>
  )
}
