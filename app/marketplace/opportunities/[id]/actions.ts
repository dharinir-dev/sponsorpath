'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createEventNotification } from '@/lib/notifications'
import { isValidUuid, validateApplicationMessage } from '@/lib/validation'
import type { ProfileRow } from '@/lib/types'

export type ApplyActionState = {
  success: boolean
  error: string | null
  message: string | null
}

export async function applyToOpportunity(
  _prevState: ApplyActionState,
  formData: FormData
): Promise<ApplyActionState> {
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return {
      success: false,
      error: 'Please log in to apply for this opportunity.',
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
      error: 'Only authenticated athlete accounts can apply for opportunities.',
      message: null,
    }
  }

  const rawOpportunityId = formData.get('opportunityId')
  if (typeof rawOpportunityId !== 'string' || !isValidUuid(rawOpportunityId)) {
    return {
      success: false,
      error: 'Invalid opportunity identifier.',
      message: null,
    }
  }
  const opportunityId = rawOpportunityId.trim()

  const messageResult = validateApplicationMessage(formData.get('message'))
  if (!messageResult.ok) {
    return {
      success: false,
      error: messageResult.error,
      message: null,
    }
  }

  const { data: opportunity, error: oppError } = await supabase
    .from('sponsorship_opportunities')
    .select('id, status')
    .eq('id', opportunityId)
    .maybeSingle<{ id: string; status: string }>()

  if (oppError) {
    return {
      success: false,
      error: 'Unable to verify this opportunity right now. Please try again.',
      message: null,
    }
  }

  if (!opportunity) {
    return {
      success: false,
      error: 'This sponsorship opportunity could not be found.',
      message: null,
    }
  }

  if (opportunity.status !== 'open') {
    return {
      success: false,
      error: 'This opportunity is closed and no longer accepting applications.',
      message: null,
    }
  }

  const { data: existingApplication, error: existingError } = await supabase
    .from('opportunity_applications')
    .select('id, status')
    .eq('opportunity_id', opportunityId)
    .eq('athlete_id', user.id)
    .maybeSingle<{ id: string; status: string }>()

  if (existingError) {
    return {
      success: false,
      error: 'Unable to check your application status right now. Please try again.',
      message: null,
    }
  }

  if (existingApplication) {
    return {
      success: false,
      error: 'You have already applied for this opportunity.',
      message: null,
    }
  }

  // Always derive athlete_id from the authenticated session user.
  const { data: insertedApplication, error: insertError } = await supabase
    .from('opportunity_applications')
    .insert({
      opportunity_id: opportunityId,
      athlete_id: user.id,
      message: messageResult.value,
      status: 'pending',
    })
    .select('id')
    .single<{ id: string }>()

  if (insertError) {
    if (insertError.code === '23505') {
      return {
        success: false,
        error: 'You have already applied for this opportunity.',
        message: null,
      }
    }
    if (insertError.code === '42501') {
      return {
        success: false,
        error: 'You do not have permission to apply for this opportunity.',
        message: null,
      }
    }
    console.error('Application insert error:', insertError.code, insertError.message)
    return {
      success: false,
      error: 'Unable to submit your application right now. Please try again.',
      message: null,
    }
  }

  if (insertedApplication?.id) {
    await createEventNotification(
      supabase,
      'application_received',
      insertedApplication.id
    )
  }

  revalidatePath(`/marketplace/opportunities/${opportunityId}`)
  revalidatePath('/marketplace/opportunities')
  revalidatePath('/applications')
  revalidatePath('/sponsor/applications')
  revalidatePath('/dashboard')

  return {
    success: true,
    error: null,
    message: 'Your application has been submitted successfully.',
  }
}
