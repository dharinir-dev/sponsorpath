import { Suspense } from 'react'
import { io } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import SponsorOnboardingForm from './SponsorOnboardingForm'

async function SponsorOnboardingContent() {
  await io()

  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (!profile || profile.role !== 'sponsor') {
    redirect('/dashboard')
  }

  const { data: sponsor } = await supabase
    .from('sponsor_profiles')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle()

  if (sponsor) {
    redirect('/dashboard')
  }

  return <SponsorOnboardingForm />
}

export default function SponsorOnboardingPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
          <div className="flex flex-col items-center gap-3 text-slate-600">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-200 border-t-teal-600" />
            <p className="text-sm font-medium">Loading sponsor onboarding...</p>
          </div>
        </main>
      }
    >
      <SponsorOnboardingContent />
    </Suspense>
  )
}
