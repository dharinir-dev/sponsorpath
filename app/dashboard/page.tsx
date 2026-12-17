import { handleLogout } from './actions'
import { io } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '../../lib/supabase/server'

export default async function DashboardPage() {
  await io()

  const supabase = await createClient()

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    redirect('/login')
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('full_name, role, city')
    .eq('id', user.id)
    .single()

  if (profileError || !profile) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p>Unable to load your profile. Please contact support.</p>
      </main>
    )
  }

  

  return (
    <main className="min-h-screen bg-slate-100 p-8">
      <div className="mx-auto max-w-4xl rounded-2xl bg-white p-8 shadow">
        <h1 className="text-3xl font-bold text-slate-900">
          Welcome to SponsorPath!
        </h1>

        <p className="mt-3 text-slate-600">
          Hello, {profile.full_name}
        </p>

        <div className="mt-8 rounded-xl bg-blue-50 p-6">
          <h2 className="text-xl font-semibold text-blue-900">
            Your Profile
          </h2>

          <p className="mt-3">
            <strong>Name:</strong> {profile.full_name}
          </p>

          <p className="mt-2">
            <strong>Account Type:</strong> {profile.role}
          </p>

          <p className="mt-2">
            <strong>City:</strong> {profile.city || 'Not provided'}
          </p>
        </div>

        <form action={handleLogout} className="mt-8">
          <button
            type="submit"
            className="rounded-lg bg-red-600 px-6 py-3 font-semibold text-white hover:bg-red-700"
          >
            Logout
          </button>
        </form>
      </div>
    </main>
  )
}
