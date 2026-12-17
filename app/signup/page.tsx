
'use client'

import { useState } from 'react'
import { createClient } from '../../lib/supabase/client'

export default function SignupPage() {
  const [role, setRole] = useState('athlete')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [city, setCity] = useState('')
  const [sport, setSport] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    const supabase = createClient()

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
        data: {
          full_name: fullName,
          city,
          role,
          ...(role === 'athlete'
            ? { sport }
            : { company_name: companyName }),
        },
      },
    })

    if (error) {
      setMessage(error.message)
    } else {
      setMessage(
        'Registration successful! Please check your email to confirm your account.'
      )
    }

    setLoading(false)
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="mb-2 text-3xl font-bold text-slate-900">
          Join SponsorPath
        </h1>

        <p className="mb-6 text-slate-500">
          Connect athletes with sponsors and opportunities.
        </p>

        <form onSubmit={handleSignup} className="space-y-4">
          <div>
            <label className="mb-1 block font-medium">Full Name</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg border p-3"
              placeholder="Enter your full name"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium">Email</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border p-3"
              placeholder="Enter your email"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium">Password</label>
            <input
              required
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border p-3"
              placeholder="Minimum 6 characters"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium">City</label>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-lg border p-3"
              placeholder="Enter your city"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium">Register as</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded-lg border p-3"
            >
              <option value="athlete">Athlete</option>
              <option value="sponsor">Sponsor</option>
            </select>
          </div>

          {role === 'athlete' ? (
            <div>
              <label className="mb-1 block font-medium">Sport</label>
              <input
                required
                value={sport}
                onChange={(e) => setSport(e.target.value)}
                className="w-full rounded-lg border p-3"
                placeholder="e.g. Athletics, Cricket, Football"
              />
            </div>
          ) : (
            <div>
              <label className="mb-1 block font-medium">Company Name</label>
              <input
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full rounded-lg border p-3"
                placeholder="Enter company name"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-700 p-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>

          {message && (
            <p className="text-center text-sm text-blue-700">
              {message}
            </p>
          )}
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <a href="/login" className="font-semibold text-blue-700">
            Login
          </a>
        </p>
      </div>
    </main>
  )
}
