import type { UserRole } from './types'

export type NavItem = {
  label: string
  href: string
  matchPrefixes?: string[]
}

export const ATHLETE_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard' },
  {
    label: 'Find Sponsors',
    href: '/marketplace/opportunities',
    matchPrefixes: ['/marketplace/opportunities'],
  },
  { label: 'My Applications', href: '/applications' },
  { label: 'Sponsorship Offers', href: '/offers' },
  { label: 'My Profile', href: '/profile' },
]

export const SPONSOR_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard' },
  {
    label: 'Discover Athletes',
    href: '/athletes',
    matchPrefixes: ['/athletes'],
  },
  { label: 'Post Opportunity', href: '/opportunities/create' },
  {
    label: 'Manage Opportunities',
    href: '/opportunities/manage',
    matchPrefixes: ['/opportunities/manage'],
  },
  { label: 'Applications', href: '/sponsor/applications' },
  { label: 'My Offers', href: '/sponsor/offers' },
  { label: 'Company Profile', href: '/profile' },
]

export function getNavItemsForRole(role: UserRole | string | null): NavItem[] {
  if (role === 'athlete') return ATHLETE_NAV_ITEMS
  if (role === 'sponsor') return SPONSOR_NAV_ITEMS
  return [{ label: 'Dashboard', href: '/dashboard' }]
}
