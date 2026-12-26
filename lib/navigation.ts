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
  {
    label: 'Sponsorship Offers',
    href: '/athlete/offers',
    matchPrefixes: ['/athlete/offers'],
  },
  {
    label: 'My Profile',
    href: '/profile',
    matchPrefixes: ['/profile'],
  },
]

export const SPONSOR_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard' },
  {
    label: 'Discover Athletes',
    href: '/athletes',
    matchPrefixes: ['/athletes'],
  },
  {
    label: 'Create Opportunity',
    href: '/sponsor/opportunities/new',
    matchPrefixes: ['/sponsor/opportunities/new'],
  },
  {
    label: 'My Opportunities',
    href: '/sponsor/opportunities',
  },
  {
    label: 'Applications',
    href: '/sponsor/applications',
    matchPrefixes: ['/sponsor/applications'],
  },
  { label: 'My Offers', href: '/offers', matchPrefixes: ['/offers'] },
  {
    label: 'Company Profile',
    href: '/sponsor/profile',
    matchPrefixes: ['/sponsor/profile'],
  },
]

export function getNavItemsForRole(role: UserRole | string | null): NavItem[] {
  if (role === 'athlete') return ATHLETE_NAV_ITEMS
  if (role === 'sponsor') return SPONSOR_NAV_ITEMS
  return [{ label: 'Dashboard', href: '/dashboard' }]
}
