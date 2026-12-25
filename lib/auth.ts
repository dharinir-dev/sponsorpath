import { io } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { ProfileRow, UserRole } from '@/lib/types'

export async function getAuthenticatedContext() {
  await io()

  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect('/login')
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, role, full_name, city, created_at')
    .eq('id', user.id)
    .maybeSingle<ProfileRow>()

  return {
    supabase,
    user,
    profile: profileError ? null : profile,
  }
}

export async function requireRole(expectedRole: UserRole) {
  const context = await getAuthenticatedContext()

  if (!context.profile || context.profile.role !== expectedRole) {
    redirect('/dashboard')
  }

  return {
    supabase: context.supabase,
    user: context.user,
    profile: context.profile,
  }
}
