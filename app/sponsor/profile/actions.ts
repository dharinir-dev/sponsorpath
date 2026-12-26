'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { validateOptionalText, validateRequiredText } from '@/lib/validation'
import type { ProfileRow } from '@/lib/types'

export type SponsorProfileActionState = {
  success: boolean
  error: string | null
  message: string | null
}

export async function updateSponsorProfile(
  _prevState: SponsorProfileActionState,
  formData: FormData
): Promise<SponsorProfileActionState> {
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return {
      success: false,
      error: 'Please log in to update your company profile.',
      message: null,
    }
  }

  const { data: account, error: accountError } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('id', user.id)
    .maybeSingle<Pick<ProfileRow, 'id' | 'role'>>()

  if (accountError || !account || account.role !== 'sponsor') {
    return {
      success: false,
      error: 'Only authenticated sponsor accounts can edit a company profile.',
      message: null,
    }
  }

  const companyNameRes = validateRequiredText(
    formData.get('company_name'),
    'Company name',
    120
  )
  if (!companyNameRes.ok) {
    return { success: false, error: companyNameRes.error, message: null }
  }

  const industryRes = validateOptionalText(
    formData.get('industry'),
    'Industry',
    80
  )
  if (!industryRes.ok) {
    return { success: false, error: industryRes.error, message: null }
  }

  const budgetRangeRes = validateOptionalText(
    formData.get('budget_range'),
    'Budget range',
    80
  )
  if (!budgetRangeRes.ok) {
    return { success: false, error: budgetRangeRes.error, message: null }
  }

  const interestsRes = validateOptionalText(
    formData.get('interests'),
    'Sponsorship interests',
    1000
  )
  if (!interestsRes.ok) {
    return { success: false, error: interestsRes.error, message: null }
  }

  const { data: updatedRows, error: updateError } = await supabase
    .from('sponsor_profiles')
    .update({
      company_name: companyNameRes.value,
      industry: industryRes.value,
      budget_range: budgetRangeRes.value,
      interests: interestsRes.value,
    })
    .eq('user_id', user.id)
    .select('user_id')

  if (updateError) {
    if (updateError.code === '42501') {
      return {
        success: false,
        error:
          'You do not have permission to update your sponsor profile under current database policies.',
        message: null,
      }
    }
    if (updateError.code === '23514' || updateError.code === '22P02') {
      return {
        success: false,
        error: 'Please check your company profile fields and try again.',
        message: null,
      }
    }
    console.error(
      'Sponsor profile update error:',
      updateError.code,
      updateError.message
    )
    return {
      success: false,
      error: 'Unable to save your company profile right now. Please try again.',
      message: null,
    }
  }

  if (!updatedRows || updatedRows.length === 0) {
    return {
      success: false,
      error:
        'Your sponsor profile could not be updated. Make sure you have completed sponsor onboarding.',
      message: null,
    }
  }

  revalidatePath('/sponsor/profile')
  revalidatePath('/dashboard')
  revalidatePath('/marketplace/opportunities')

  return {
    success: true,
    error: null,
    message: 'Your company profile has been updated.',
  }
}
