import { SponsorPathLogo } from '@/components/SponsorPathLogo'
import { DesktopNav, MobileNav } from '@/components/AppNav'
import { NotificationCenter } from '@/components/NotificationCenter'
import { handleLogout } from '@/app/dashboard/actions'
import { getNavItemsForRole } from '@/lib/navigation'
import type { UserRole } from '@/lib/types'

type AppShellProps = {
  role: UserRole | string | null
  children: React.ReactNode
}

export function AppShell({ role, children }: AppShellProps) {
  const isSponsor = role === 'sponsor'
  const isAthlete = role === 'athlete'
  const roleLabel = isAthlete ? 'Athlete' : isSponsor ? 'Sponsor' : 'Member'
  const navItems = getNavItemsForRole(role)

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="relative mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex shrink-0 items-center gap-6">
            <SponsorPathLogo href="/dashboard" size="sm" />
          </div>

          <DesktopNav items={navItems} />

          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <NotificationCenter role={role} />

            <span
              className={`hidden rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset lg:inline-flex ${
                isSponsor
                  ? 'bg-teal-50 text-teal-800 ring-teal-200'
                  : 'bg-slate-100 text-slate-800 ring-slate-200'
              }`}
            >
              {roleLabel}
            </span>

            <form action={handleLogout} className="hidden lg:block">
              <button
                type="submit"
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50"
              >
                Logout
              </button>
            </form>

            <MobileNav
              items={navItems}
              roleLabel={roleLabel}
              isSponsor={isSponsor}
              logoutAction={handleLogout}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {children}
      </main>
    </div>
  )
}
