'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

type MarketplaceFiltersProps = {
  basePath: string
  initialQuery: string
  initialSport: string
  initialLocation: string
  availableSports: string[]
}

export function MarketplaceFilters({
  basePath,
  initialQuery,
  initialSport,
  initialLocation,
  availableSports,
}: MarketplaceFiltersProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const [query, setQuery] = useState(initialQuery)
  const [sport, setSport] = useState(initialSport)
  const [location, setLocation] = useState(initialLocation)

  const hasFilters = Boolean(initialQuery || initialSport || initialLocation)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    const params = new URLSearchParams()
    if (query.trim()) params.set('q', query.trim())
    if (sport.trim()) params.set('sport', sport.trim())
    if (location.trim()) params.set('location', location.trim())

    const target = params.toString() ? `${basePath}?${params.toString()}` : basePath

    startTransition(() => {
      router.push(target)
    })
  }

  function handleReset() {
    setQuery('')
    setSport('')
    setLocation('')
    startTransition(() => {
      router.push(basePath)
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
      aria-label="Filter sponsorship opportunities"
    >
      <div className="grid gap-4 md:grid-cols-12 md:items-end">
        <div className="md:col-span-5">
          <label
            htmlFor="opportunity-search"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            Search by Title
          </label>
          <input
            id="opportunity-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. Track Equipment Grant, Youth Cricket..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
        </div>

        <div className="md:col-span-3">
          <label
            htmlFor="opportunity-sport"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            Sport
          </label>
          <select
            id="opportunity-sport"
            value={sport}
            onChange={(e) => setSport(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          >
            <option value="">All sports</option>
            {availableSports.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor="opportunity-location"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            Location
          </label>
          <input
            id="opportunity-location"
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Mumbai"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
        </div>

        <div className="flex gap-2 md:col-span-2">
          <button
            type="submit"
            disabled={isPending}
            className="flex-1 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? 'Filtering...' : 'Filter'}
          </button>
          {hasFilters && (
            <button
              type="button"
              onClick={handleReset}
              disabled={isPending}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Clear
            </button>
          )}
        </div>
      </div>
    </form>
  )
}
