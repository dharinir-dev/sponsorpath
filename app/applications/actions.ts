'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { isValidUuid } from '@/lib/validation'
import type { ProfileRow } from '@/lib/types'

export type WithdrawActionResult = {
  success: boolean
  error: string | null
  message: string | null
}

export async function withdrawApplication(
  applicationId: string
): Promise<WithdrawActionResult> {
  if (!isValidUuid(applicationId)) {
    return {
      success: false,
      error: 'Invalid application identifier.',
      message: null,
    }
  }
  const normalizedId = applicationId.trim()

  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return {
      success: false,
      error: 'Please log in to manage your applications.',
      message: null,
    }
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('id', user.id)
    .maybeSingle<Pick<ProfileRow, 'id' | 'role'>>()

  if (profileError || !profile || profile.role !== 'athlete') {
    return {
      success: false,
      error: 'Only authenticated athlete accounts can withdraw applications.',
      message: null,
    }
  }

  const { data: application, error: fetchError } = await supabase
    .from('opportunity_applications')
    .select('id, opportunity_id, status')
    .eq('id', normalizedId)
    .eq('athlete_id', user.id)
    .maybeSingle<{ id: string; opportunity_id: string; status: string }>()

  if (fetchError) {
    return {
      success: false,
      error: 'Unable to verify this application right now. Please try again.',
      message: null,
    }
  }

  if (!application) {
    return {
      success: false,
      error: 'Application not found.',
      message: null,
    }
  }

  if (application.status !== 'pending') {
    return {
      success: false,
      error: 'Only pending applications can be withdrawn.',
      message: null,
    }
  }

  // Delete rather than updating status to withdrawn, matching existing RLS policy.
  const { data: deletedRows, error: deleteError } = await supabase
    .from('opportunity_applications')
    .delete()
    .eq('id', normalizedId)
    .eq('athlete_id', user.id)
    .eq('status', 'pending')
    .select('id, opportunity_id')

  if (deleteError) {
    if (deleteError.code === '42501') {
      return {
        success: false,
        error: 'You do not have permission to withdraw this application.',
        message: null,
      }
    }
    console.error('Application delete error:', deleteError.code, deleteError.message)
    return {
      success: false,
      error: 'Unable to withdraw this application right now. Please try again.',
      message: null,
    }
  }

  if (!deletedRows || deletedRows.length === 0) {
    return {
      success: false,
      error:
        'This application could not be withdrawn. It may have already been reviewed or removed.',
      message: null,
    }
  }

  revalidatePath('/applications')
  revalidatePath('/marketplace/opportunities')
  revalidatePath(`/marketplace/opportunities/${application.opportunity_id}`)
  revalidatePath('/sponsor/applications')
  revalidatePath('/dashboard')

  return {
    success: true,
    error: null,
    message: 'Your application has been withdrawn.',
  }
}
