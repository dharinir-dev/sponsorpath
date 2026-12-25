'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { NavItem } from '@/lib/navigation'

type AppNavProps = {
  items: NavItem[]
  roleLabel: string
  isSponsor: boolean
  logoutAction: () => Promise<void>
}

function isActiveRoute(pathname: string, item: NavItem): boolean {
  if (pathname === item.href) return true
  if (item.matchPrefixes) {
    return item.matchPrefixes.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    )
  }
  return false
}

export function DesktopNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname()

  return (
    <nav aria-label="Application navigation" className="hidden items-center gap-1 lg:flex">
      {items.map((item) => {
        const active = isActiveRoute(pathname, item)
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition ${
              active
                ? 'bg-teal-50 text-teal-800 ring-1 ring-inset ring-teal-200'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}

export function MobileNav({
  items,
  roleLabel,
  isSponsor,
  logoutAction,
}: AppNavProps) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="mobile-app-nav"
        aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
        className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
      >
        {open ? (
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M18 6L6 18" />
            <path d="M6 6l12 12" />
          </svg>
        ) : (
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 6h16" />
            <path d="M4 12h16" />
            <path d="M4 18h16" />
          </svg>
        )}
      </button>

      {open && (
        <div
          id="mobile-app-nav"
          className="absolute inset-x-0 top-full z-40 border-b border-slate-200 bg-white shadow-lg"
        >
          <nav
            aria-label="Mobile navigation"
            className="mx-auto max-w-7xl space-y-1 px-4 py-4 sm:px-6"
          >
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
                  isSponsor
                    ? 'bg-teal-50 text-teal-800 ring-teal-200'
                    : 'bg-slate-100 text-slate-800 ring-slate-200'
                }`}
              >
                {roleLabel} Account
              </span>
            </div>

            {items.map((item) => {
              const active = isActiveRoute(pathname, item)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  className={`block rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    active
                      ? 'bg-teal-50 text-teal-800 ring-1 ring-inset ring-teal-200'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}

            <div className="border-t border-slate-100 pt-3">
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-center text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
                >
                  Logout
                </button>
              </form>
            </div>
          </nav>
        </div>
      )}
    </div>
  )
}
