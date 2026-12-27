import type { SupabaseClient } from '@supabase/supabase-js'
import type { AthleteAnalytics, SponsorAnalytics } from './types'

export type AnalyticsResult<T> = {
  data: T | null
  error: string | null
}

/**
 * Fetches exact athlete dashboard counts directly from Supabase using
 * HEAD count queries (no row payloads transferred, no 1,000-row cap).
 * Strictly scoped to the authenticated athlete's userId and RLS policies.
 */
export async function getAthleteAnalytics(
  supabase: SupabaseClient,
  userId: string
): Promise<AnalyticsResult<AthleteAnalytics>> {
  const [
    totalAppsRes,
    pendingAppsRes,
    acceptedAppsRes,
    rejectedAppsRes,
    totalOffersRes,
    acceptedOffersRes,
  ] = await Promise.all([
    supabase
      .from('opportunity_applications')
      .select('id', { count: 'exact', head: true })
      .eq('athlete_id', userId),
    supabase
      .from('opportunity_applications')
      .select('id', { count: 'exact', head: true })
      .eq('athlete_id', userId)
      .eq('status', 'pending'),
    supabase
      .from('opportunity_applications')
      .select('id', { count: 'exact', head: true })
      .eq('athlete_id', userId)
      .eq('status', 'accepted'),
    supabase
      .from('opportunity_applications')
      .select('id', { count: 'exact', head: true })
      .eq('athlete_id', userId)
      .eq('status', 'rejected'),
    supabase
      .from('sponsorship_offers')
      .select('id', { count: 'exact', head: true })
      .eq('athlete_id', userId),
    supabase
      .from('sponsorship_offers')
      .select('id', { count: 'exact', head: true })
      .eq('athlete_id', userId)
      .eq('status', 'accepted'),
  ])

  const firstError =
    totalAppsRes.error ||
    pendingAppsRes.error ||
    acceptedAppsRes.error ||
    rejectedAppsRes.error ||
    totalOffersRes.error ||
    acceptedOffersRes.error

  if (firstError) {
    console.error('Athlete analytics error:', firstError.code, firstError.message)
    return {
      data: null,
      error: 'Unable to load your activity analytics right now.',
    }
  }

  return {
    data: {
      totalApplications: totalAppsRes.count ?? 0,
      pendingApplications: pendingAppsRes.count ?? 0,
      acceptedApplications: acceptedAppsRes.count ?? 0,
      rejectedApplications: rejectedAppsRes.count ?? 0,
      offersReceived: totalOffersRes.count ?? 0,
      acceptedOffers: acceptedOffersRes.count ?? 0,
    },
    error: null,
  }
}

/**
 * Fetches exact sponsor dashboard counts directly from Supabase using
 * HEAD count queries (no row payloads transferred, no N+1 queries).
 * Strictly scoped to the authenticated sponsor's userId and RLS policies.
 */
export async function getSponsorAnalytics(
  supabase: SupabaseClient,
  userId: string
): Promise<AnalyticsResult<SponsorAnalytics>> {
  const [
    totalOppsRes,
    openOppsRes,
    closedOppsRes,
    ownedOppIdsRes,
    totalOffersRes,
    acceptedOffersRes,
  ] = await Promise.all([
    supabase
      .from('sponsorship_opportunities')
      .select('id', { count: 'exact', head: true })
      .eq('sponsor_id', userId),
    supabase
      .from('sponsorship_opportunities')
      .select('id', { count: 'exact', head: true })
      .eq('sponsor_id', userId)
      .eq('status', 'open'),
    supabase
      .from('sponsorship_opportunities')
      .select('id', { count: 'exact', head: true })
      .eq('sponsor_id', userId)
      .eq('status', 'closed'),
    supabase
      .from('sponsorship_opportunities')
      .select('id')
      .eq('sponsor_id', userId),
    supabase
      .from('sponsorship_offers')
      .select('id', { count: 'exact', head: true })
      .eq('sponsor_id', userId),
    supabase
      .from('sponsorship_offers')
      .select('id', { count: 'exact', head: true })
      .eq('sponsor_id', userId)
      .eq('status', 'accepted'),
  ])

  const firstError =
    totalOppsRes.error ||
    openOppsRes.error ||
    closedOppsRes.error ||
    ownedOppIdsRes.error ||
    totalOffersRes.error ||
    acceptedOffersRes.error

  if (firstError) {
    console.error('Sponsor analytics error:', firstError.code, firstError.message)
    return {
      data: null,
      error: 'Unable to load your sponsorship analytics right now.',
    }
  }

  const ownedOppIds = (ownedOppIdsRes.data ?? []).map(
    (row: { id: string }) => row.id
  )

  let applicationsReceived = 0
  let pendingApplications = 0
  let acceptedApplications = 0

  if (ownedOppIds.length > 0) {
    const [totalAppsRes, pendingAppsRes, acceptedAppsRes] = await Promise.all([
      supabase
        .from('opportunity_applications')
        .select('id', { count: 'exact', head: true })
        .in('opportunity_id', ownedOppIds),
      supabase
        .from('opportunity_applications')
        .select('id', { count: 'exact', head: true })
        .in('opportunity_id', ownedOppIds)
        .eq('status', 'pending'),
      supabase
        .from('opportunity_applications')
        .select('id', { count: 'exact', head: true })
        .in('opportunity_id', ownedOppIds)
        .eq('status', 'accepted'),
    ])

    const appError =
      totalAppsRes.error || pendingAppsRes.error || acceptedAppsRes.error

    if (appError) {
      console.error(
        'Sponsor application analytics error:',
        appError.code,
        appError.message
      )
      return {
        data: null,
        error: 'Unable to load application analytics right now.',
      }
    }

    applicationsReceived = totalAppsRes.count ?? 0
    pendingApplications = pendingAppsRes.count ?? 0
    acceptedApplications = acceptedAppsRes.count ?? 0
  }

  return {
    data: {
      totalOpportunities: totalOppsRes.count ?? 0,
      openOpportunities: openOppsRes.count ?? 0,
      closedOpportunities: closedOppsRes.count ?? 0,
      applicationsReceived,
      pendingApplications,
      acceptedApplications,
      offersSent: totalOffersRes.count ?? 0,
      acceptedOffers: acceptedOffersRes.count ?? 0,
    },
    error: null,
  }
}
