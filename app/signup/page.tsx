'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { SponsorPathLogo } from '@/components/SponsorPathLogo'

type UserRole = 'athlete' | 'sponsor'

function SignupForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialRole: UserRole =
    searchParams.get('role') === 'sponsor' ? 'sponsor' : 'athlete'

  const [role, setRole] = useState<UserRole>(initialRole)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [city, setCity] = useState('')
  const [sport, setSport] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    setIsError(false)

    const supabase = createClient()

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
        data: {
          full_name: fullName.trim(),
          city: city.trim(),
          role,
          ...(role === 'athlete'
            ? { sport: sport.trim() }
            : { company_name: companyName.trim() }),
        },
      },
    })

    if (error) {
      setIsError(true)
      setMessage(error.message)
      setLoading(false)
      return
    }

    if (data.session) {
      router.push('/dashboard')
      router.refresh()
      return
    }

    setMessage(
      'Registration successful! Please check your email to confirm your account, then log in.'
    )
    setLoading(false)
  }

  return (
    <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        Join SponsorPath
      </h1>

      <p className="mt-1.5 text-sm text-slate-600">
        Connect athletes with sponsors and opportunities.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setRole('athlete')}
          className={`rounded-lg py-2 text-sm font-semibold transition ${
            role === 'athlete'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          I&apos;m an Athlete
        </button>
        <button
          type="button"
          onClick={() => setRole('sponsor')}
          className={`rounded-lg py-2 text-sm font-semibold transition ${
            role === 'sponsor'
              ? 'bg-teal-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          I&apos;m a Sponsor
        </button>
      </div>

      <form onSubmit={handleSignup} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="full-name"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Full Name
          </label>
          <input
            id="full-name"
            required
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            placeholder="Enter your full name"
          />
        </div>

        <div>
          <label
            htmlFor="signup-email"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Email
          </label>
          <input
            id="signup-email"
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label
            htmlFor="signup-password"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Password
          </label>
          <input
            id="signup-password"
            required
            type="password"
            autoComplete="new-password"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            placeholder="Minimum 6 characters"
          />
        </div>

        <div>
          <label
            htmlFor="city"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            City
          </label>
          <input
            id="city"
            autoComplete="address-level2"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            placeholder="Enter your city"
          />
        </div>

        <div>
          <label
            htmlFor="role"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Register as
          </label>
          <select
            id="role"
            value={role}
            onChange={(e) =>
              setRole(e.target.value === 'sponsor' ? 'sponsor' : 'athlete')
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          >
            <option value="athlete">Athlete</option>
            <option value="sponsor">Sponsor</option>
          </select>
        </div>

        {role === 'athlete' ? (
          <div>
            <label
              htmlFor="sport"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Sport
            </label>
            <input
              id="sport"
              required
              value={sport}
              onChange={(e) => setSport(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              placeholder="e.g. Athletics, Cricket, Football"
            />
          </div>
        ) : (
          <div>
            <label
              htmlFor="company-name"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Company Name
            </label>
            <input
              id="company-name"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              placeholder="Enter company name"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className={`w-full rounded-lg px-4 py-3 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
            role === 'athlete'
              ? 'bg-slate-900 hover:bg-slate-800'
              : 'bg-teal-600 hover:bg-teal-700'
          }`}
        >
          {loading
            ? 'Creating Account...'
            : role === 'athlete'
              ? 'Create Athlete Account'
              : 'Create Sponsor Account'}
        </button>

        {message && (
          <p
            role={isError ? 'alert' : 'status'}
            className={`rounded-lg border p-3 text-center text-sm ${
              isError
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-teal-200 bg-teal-50 text-teal-800'
            }`}
          >
            {message}
          </p>
        )}
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link
          href="/login"
          className="font-semibold text-teal-700 hover:text-teal-800 hover:underline"
        >
          Login
        </Link>
      </p>
    </div>
  )
}

export default function SignupPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <div className="mb-8">
        <SponsorPathLogo />
      </div>

      <Suspense
        fallback={
          <div className="flex w-full max-w-lg items-center justify-center rounded-2xl border border-slate-200 bg-white p-12 shadow-sm">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-200 border-t-teal-600" />
          </div>
        }
      >
        <SignupForm />
      </Suspense>
    </main>
  )
}
