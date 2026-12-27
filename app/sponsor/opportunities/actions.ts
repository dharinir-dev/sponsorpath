'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { isValidUuid, validateOpportunityFormData } from '@/lib/validation'
import type { OpportunityStatus, ProfileRow } from '@/lib/types'

export type OpportunityFormState = {
  success: boolean
  error: string | null
  message: string | null
}

export type OpportunityMutationResult = {
  success: boolean
  error: string | null
  message: string | null
}

async function getAuthenticatedSponsor() {
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return { ok: false as const, error: 'Please log in to manage opportunities.' }
  }

  const { data: account, error: accountError } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('id', user.id)
    .maybeSingle<Pick<ProfileRow, 'id' | 'role'>>()

  if (accountError || !account || account.role !== 'sponsor') {
    return {
      ok: false as const,
      error: 'Only authenticated sponsor accounts can manage opportunities.',
    }
  }

  return { ok: true as const, supabase, user }
}

export async function createOpportunity(
  _prevState: OpportunityFormState,
  formData: FormData
): Promise<OpportunityFormState> {
  const auth = await getAuthenticatedSponsor()
  if (!auth.ok) {
    return { success: false, error: auth.error, message: null }
  }

  const validated = validateOpportunityFormData(formData)
  if (!validated.ok) {
    return { success: false, error: validated.error, message: null }
  }

  // Always derive sponsor_id from the authenticated session user and publish as open.
  const { error: insertError } = await auth.supabase
    .from('sponsorship_opportunities')
    .insert({
      sponsor_id: auth.user.id,
      title: validated.data.title,
      description: validated.data.description,
      sport: validated.data.sport,
      location: validated.data.location,
      budget_min: validated.data.budget_min,
      budget_max: validated.data.budget_max,
      currency: validated.data.currency,
      requirements: validated.data.requirements,
      status: 'open',
    })

  if (insertError) {
    if (insertError.code === '42501') {
      return {
        success: false,
        error:
          'You do not have permission to create opportunities under current database policies.',
        message: null,
      }
    }
    if (insertError.code === '23514' || insertError.code === '22P02') {
      return {
        success: false,
        error: 'Please check your opportunity details and budget values.',
        message: null,
      }
    }
    console.error(
      'Opportunity insert error:',
      insertError.code,
      insertError.message
    )
    return {
      success: false,
      error: 'Unable to publish this opportunity right now. Please try again.',
      message: null,
    }
  }

  revalidatePath('/sponsor/opportunities')
  revalidatePath('/marketplace/opportunities')
  revalidatePath('/dashboard')
  redirect('/sponsor/opportunities')
}

export async function updateOpportunity(
  _prevState: OpportunityFormState,
  formData: FormData
): Promise<OpportunityFormState> {
  const auth = await getAuthenticatedSponsor()
  if (!auth.ok) {
    return { success: false, error: auth.error, message: null }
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

  const validated = validateOpportunityFormData(formData)
  if (!validated.ok) {
    return { success: false, error: validated.error, message: null }
  }

  const { data: updatedRows, error: updateError } = await auth.supabase
    .from('sponsorship_opportunities')
    .update({
      title: validated.data.title,
      description: validated.data.description,
      sport: validated.data.sport,
      location: validated.data.location,
      budget_min: validated.data.budget_min,
      budget_max: validated.data.budget_max,
      currency: validated.data.currency,
      requirements: validated.data.requirements,
    })
    .eq('id', opportunityId)
    .eq('sponsor_id', auth.user.id)
    .select('id')

  if (updateError) {
    if (updateError.code === '42501') {
      return {
        success: false,
        error:
          'You do not have permission to edit this opportunity under current database policies.',
        message: null,
      }
    }
    if (updateError.code === '23514' || updateError.code === '22P02') {
      return {
        success: false,
        error: 'Please check your opportunity details and budget values.',
        message: null,
      }
    }
    console.error(
      'Opportunity update error:',
      updateError.code,
      updateError.message
    )
    return {
      success: false,
      error: 'Unable to save your changes right now. Please try again.',
      message: null,
    }
  }

  if (!updatedRows || updatedRows.length === 0) {
    return {
      success: false,
      error: 'Opportunity not found or you do not have permission to edit it.',
      message: null,
    }
  }

  revalidatePath('/sponsor/opportunities')
  revalidatePath(`/sponsor/opportunities/${opportunityId}/edit`)
  revalidatePath('/marketplace/opportunities')
  revalidatePath(`/marketplace/opportunities/${opportunityId}`)
  revalidatePath('/applications')
  revalidatePath('/sponsor/applications')

  return {
    success: true,
    error: null,
    message: 'Opportunity updated successfully.',
  }
}

export async function setOpportunityStatus(
  opportunityId: string,
  nextStatus: OpportunityStatus
): Promise<OpportunityMutationResult> {
  if (!isValidUuid(opportunityId)) {
    return {
      success: false,
      error: 'Invalid opportunity identifier.',
      message: null,
    }
  }
  if (nextStatus !== 'open' && nextStatus !== 'closed') {
    return {
      success: false,
      error: 'Invalid opportunity status.',
      message: null,
    }
  }
  const normalizedId = opportunityId.trim()

  const auth = await getAuthenticatedSponsor()
  if (!auth.ok) {
    return { success: false, error: auth.error, message: null }
  }

  const { data: updatedRows, error: updateError } = await auth.supabase
    .from('sponsorship_opportunities')
    .update({ status: nextStatus })
    .eq('id', normalizedId)
    .eq('sponsor_id', auth.user.id)
    .select('id, status')

  if (updateError) {
    if (updateError.code === '42501') {
      return {
        success: false,
        error:
          'You do not have permission to update this opportunity under current database policies.',
        message: null,
      }
    }
    console.error(
      'Opportunity status update error:',
      updateError.code,
      updateError.message
    )
    return {
      success: false,
      error: 'Unable to update opportunity status right now. Please try again.',
      message: null,
    }
  }

  if (!updatedRows || updatedRows.length === 0) {
    return {
      success: false,
      error: 'Opportunity not found or you do not have permission to modify it.',
      message: null,
    }
  }

  revalidatePath('/sponsor/opportunities')
  revalidatePath(`/sponsor/opportunities/${normalizedId}/edit`)
  revalidatePath('/marketplace/opportunities')
  revalidatePath(`/marketplace/opportunities/${normalizedId}`)
  revalidatePath('/applications')
  revalidatePath('/sponsor/applications')
  revalidatePath('/dashboard')

  return {
    success: true,
    error: null,
    message:
      nextStatus === 'closed'
        ? 'Opportunity closed.'
        : 'Opportunity reopened.',
  }
}

export async function deleteOpportunity(
  opportunityId: string
): Promise<OpportunityMutationResult> {
  if (!isValidUuid(opportunityId)) {
    return {
      success: false,
      error: 'Invalid opportunity identifier.',
      message: null,
    }
  }
  const normalizedId = opportunityId.trim()

  const auth = await getAuthenticatedSponsor()
  if (!auth.ok) {
    return { success: false, error: auth.error, message: null }
  }

  const { data: deletedRows, error: deleteError } = await auth.supabase
    .from('sponsorship_opportunities')
    .delete()
    .eq('id', normalizedId)
    .eq('sponsor_id', auth.user.id)
    .select('id')

  if (deleteError) {
    if (deleteError.code === '23503') {
      return {
        success: false,
        error:
          'This opportunity cannot be deleted because related applications or offers reference it. Close the opportunity instead.',
        message: null,
      }
    }
    if (deleteError.code === '42501') {
      return {
        success: false,
        error:
          'You do not have permission to delete this opportunity under current database policies.',
        message: null,
      }
    }
    console.error(
      'Opportunity delete error:',
      deleteError.code,
      deleteError.message
    )
    return {
      success: false,
      error: 'Unable to delete this opportunity right now. Please try again.',
      message: null,
    }
  }

  if (!deletedRows || deletedRows.length === 0) {
    return {
      success: false,
      error: 'Opportunity not found or you do not have permission to delete it.',
      message: null,
    }
  }

  revalidatePath('/sponsor/opportunities')
  revalidatePath('/marketplace/opportunities')
  revalidatePath(`/marketplace/opportunities/${normalizedId}`)
  revalidatePath('/applications')
  revalidatePath('/sponsor/applications')
  revalidatePath('/offers')
  revalidatePath('/dashboard')

  return {
    success: true,
    error: null,
    message: 'Opportunity deleted.',
  }
}
