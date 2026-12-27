'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createEventNotification } from '@/lib/notifications'
import { isValidUuid } from '@/lib/validation'
import type { ProfileRow } from '@/lib/types'

export type ApplicationDecision = 'accepted' | 'rejected'

export type ApplicationReviewResult = {
  success: boolean
  error: string | null
  message: string | null
}

function isApplicationDecision(value: string): value is ApplicationDecision {
  return value === 'accepted' || value === 'rejected'
}

export async function reviewApplication(
  applicationId: string,
  decision: ApplicationDecision
): Promise<ApplicationReviewResult> {
  if (!isValidUuid(applicationId)) {
    return {
      success: false,
      error: 'Invalid application identifier.',
      message: null,
    }
  }
  if (!isApplicationDecision(decision)) {
    return {
      success: false,
      error: 'Invalid application decision.',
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
      error: 'Please log in to review applications.',
      message: null,
    }
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('id', user.id)
    .maybeSingle<Pick<ProfileRow, 'id' | 'role'>>()

  if (profileError || !profile || profile.role !== 'sponsor') {
    return {
      success: false,
      error: 'Only authenticated sponsor accounts can review applications.',
      message: null,
    }
  }

  const { data: application, error: fetchError } = await supabase
    .from('opportunity_applications')
    .select('id, opportunity_id, status')
    .eq('id', normalizedId)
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
      error: 'Application not found or not accessible.',
      message: null,
    }
  }

  // Verify the authenticated sponsor owns the opportunity tied to this application.
  const { data: opportunity, error: oppError } = await supabase
    .from('sponsorship_opportunities')
    .select('id, sponsor_id')
    .eq('id', application.opportunity_id)
    .eq('sponsor_id', user.id)
    .maybeSingle<{ id: string; sponsor_id: string }>()

  if (oppError) {
    return {
      success: false,
      error: 'Unable to verify opportunity ownership right now. Please try again.',
      message: null,
    }
  }

  if (!opportunity) {
    return {
      success: false,
      error: 'You do not have permission to review this application.',
      message: null,
    }
  }

  if (application.status !== 'pending') {
    return {
      success: false,
      error: 'Only pending applications can be accepted or rejected.',
      message: null,
    }
  }

  // Only update status — never modify athlete_id, opportunity_id, or message.
  const { data: updatedRows, error: updateError } = await supabase
    .from('opportunity_applications')
    .update({ status: decision })
    .eq('id', normalizedId)
    .eq('opportunity_id', opportunity.id)
    .eq('status', 'pending')
    .select('id, opportunity_id, status')

  if (updateError) {
    if (updateError.code === '42501') {
      return {
        success: false,
        error:
          'You do not have permission to update this application under current database policies.',
        message: null,
      }
    }
    if (updateError.code === '23514') {
      return {
        success: false,
        error: 'This status change is not permitted for this application.',
        message: null,
      }
    }
    console.error('Application review error:', updateError.code, updateError.message)
    return {
      success: false,
      error: 'Unable to review this application right now. Please try again.',
      message: null,
    }
  }

  if (!updatedRows || updatedRows.length === 0) {
    return {
      success: false,
      error:
        'This application could not be updated. It may have been withdrawn, already reviewed, or blocked by a database policy.',
      message: null,
    }
  }

  await createEventNotification(
    supabase,
    decision === 'accepted' ? 'application_accepted' : 'application_rejected',
    normalizedId
  )

  revalidatePath('/sponsor/applications')
  revalidatePath('/applications')
  revalidatePath(`/marketplace/opportunities/${opportunity.id}`)
  revalidatePath('/dashboard')

  return {
    success: true,
    error: null,
    message:
      decision === 'accepted'
        ? 'Application accepted.'
        : 'Application rejected.',
  }
}
