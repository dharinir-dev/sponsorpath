'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { validateOptionalText, validateRequiredText } from '@/lib/validation'
import type { ProfileRow } from '@/lib/types'

export type ProfileActionState = {
  success: boolean
  error: string | null
  message: string | null
}

export async function updateAthleteProfile(
  _prevState: ProfileActionState,
  formData: FormData
): Promise<ProfileActionState> {
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return {
      success: false,
      error: 'Please log in to update your athlete profile.',
      message: null,
    }
  }

  const { data: account, error: accountError } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('id', user.id)
    .maybeSingle<Pick<ProfileRow, 'id' | 'role'>>()

  if (accountError || !account || account.role !== 'athlete') {
    return {
      success: false,
      error: 'Only authenticated athlete accounts can edit an athlete profile.',
      message: null,
    }
  }

  const sportRes = validateRequiredText(formData.get('sport'), 'Sport', 60)
  if (!sportRes.ok) {
    return { success: false, error: sportRes.error, message: null }
  }

  const ageGroupRes = validateOptionalText(
    formData.get('age_group'),
    'Age group',
    40
  )
  if (!ageGroupRes.ok) {
    return { success: false, error: ageGroupRes.error, message: null }
  }

  const levelRes = validateOptionalText(
    formData.get('level'),
    'Competition level',
    40
  )
  if (!levelRes.ok) {
    return { success: false, error: levelRes.error, message: null }
  }

  const bioRes = validateOptionalText(formData.get('bio'), 'Bio', 2000)
  if (!bioRes.ok) {
    return { success: false, error: bioRes.error, message: null }
  }

  const fundingGoalRes = validateOptionalText(
    formData.get('funding_goal'),
    'Funding goal',
    500
  )
  if (!fundingGoalRes.ok) {
    return { success: false, error: fundingGoalRes.error, message: null }
  }

  // Never accept or update verification_status from user input.
  const { data: updatedRows, error: updateError } = await supabase
    .from('athlete_profiles')
    .update({
      sport: sportRes.value,
      age_group: ageGroupRes.value,
      level: levelRes.value,
      bio: bioRes.value,
      funding_goal: fundingGoalRes.value,
    })
    .eq('user_id', user.id)
    .select('user_id')

  if (updateError) {
    if (updateError.code === '42501') {
      return {
        success: false,
        error:
          'You do not have permission to update your athlete profile under current database policies.',
        message: null,
      }
    }
    if (updateError.code === '23514' || updateError.code === '22P02') {
      return {
        success: false,
        error: 'Please check your profile fields and try again.',
        message: null,
      }
    }
    console.error(
      'Athlete profile update error:',
      updateError.code,
      updateError.message
    )
    return {
      success: false,
      error: 'Unable to save your athlete profile right now. Please try again.',
      message: null,
    }
  }

  if (!updatedRows || updatedRows.length === 0) {
    return {
      success: false,
      error:
        'Your athlete profile could not be updated. Make sure you have completed athlete onboarding.',
      message: null,
    }
  }

  revalidatePath('/profile')
  revalidatePath('/dashboard')
  revalidatePath('/athletes')
  revalidatePath(`/athletes/${user.id}`)

  return {
    success: true,
    error: null,
    message: 'Your athlete profile has been updated.',
  }
}
