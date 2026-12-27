export type UserRole = 'athlete' | 'sponsor'

export type OpportunityStatus = 'open' | 'closed'

export type ApplicationStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn'

export type OfferStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn'

export type NotificationType =
  | 'application_received'
  | 'application_accepted'
  | 'application_rejected'
  | 'offer_received'
  | 'offer_accepted'
  | 'offer_rejected'

export type NotificationEntityType = 'application' | 'opportunity' | 'offer'

export type VerificationStatus = 'unverified' | 'pending' | 'verified'

export type CurrencyCode = 'INR' | 'USD'

export type NotificationRow = {
  id: string
  recipient_id: string
  type: NotificationType | string
  title: string
  message: string
  entity_type: NotificationEntityType | string
  entity_id: string
  is_read: boolean
  read_at: string | null
  created_at: string
}

export type AthleteAnalytics = {
  totalApplications: number
  pendingApplications: number
  acceptedApplications: number
  rejectedApplications: number
  offersReceived: number
  acceptedOffers: number
}

export type SponsorAnalytics = {
  totalOpportunities: number
  openOpportunities: number
  closedOpportunities: number
  applicationsReceived: number
  pendingApplications: number
  acceptedApplications: number
  offersSent: number
  acceptedOffers: number
}

export type ProfileRow = {
  id: string
  role: UserRole | string | null
  full_name: string | null
  city: string | null
  created_at: string | null
}

export type AthleteProfileRow = {
  user_id: string
  sport: string | null
  age_group: string | null
  level: string | null
  bio: string | null
  funding_goal: string | number | null
  verification_status: VerificationStatus | string | null
}

export type SponsorProfileRow = {
  user_id: string
  company_name: string | null
  industry: string | null
  budget_range: string | null
  interests: string | null
}

export type SponsorPublicSummary = {
  user_id: string
  company_name: string | null
  industry: string | null
}

export type SponsorshipOpportunityRow = {
  id: string
  sponsor_id: string
  title: string
  description: string
  sport: string
  location: string | null
  budget_min: number | null
  budget_max: number | null
  currency: CurrencyCode | string
  requirements: string | null
  status: OpportunityStatus | string
  created_at: string
  updated_at: string
}

export type OpportunityApplicationRow = {
  id: string
  opportunity_id: string
  athlete_id: string
  message: string
  status: ApplicationStatus | string
  created_at: string
  updated_at: string
}

export type SponsorshipOfferRow = {
  id: string
  sponsor_id: string
  athlete_id: string
  opportunity_id: string | null
  title: string
  message: string
  amount: number
  currency: CurrencyCode | string
  status: OfferStatus | string
  created_at: string
  updated_at: string
}
