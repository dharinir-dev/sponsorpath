'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createEventNotification } from '@/lib/notifications'
import {
  isAllowedCurrency,
  isValidUuid,
  validateOfferAmount,
  validateOfferMessage,
  validateOfferTitle,
} from '@/lib/validation'
import type { ProfileRow } from '@/lib/types'

export type SendOfferActionState = {
  success: boolean
  error: string | null
  message: string | null
}

export async function sendSponsorshipOffer(
  _prevState: SendOfferActionState,
  formData: FormData
): Promise<SendOfferActionState> {
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return {
      success: false,
      error: 'Please log in to send a sponsorship offer.',
      message: null,
    }
  }

  const { data: sponsorAccount, error: sponsorProfileError } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('id', user.id)
    .maybeSingle<Pick<ProfileRow, 'id' | 'role'>>()

  if (
    sponsorProfileError ||
    !sponsorAccount ||
    sponsorAccount.role !== 'sponsor'
  ) {
    return {
      success: false,
      error: 'Only authenticated sponsor accounts can send sponsorship offers.',
      message: null,
    }
  }

  const rawAthleteId = formData.get('athleteId')
  if (typeof rawAthleteId !== 'string' || !isValidUuid(rawAthleteId)) {
    return {
      success: false,
      error: 'Invalid athlete identifier.',
      message: null,
    }
  }
  const athleteId = rawAthleteId.trim()

  if (athleteId === user.id) {
    return {
      success: false,
      error: 'You cannot send a sponsorship offer to yourself.',
      message: null,
    }
  }

  const titleResult = validateOfferTitle(formData.get('title'))
  if (!titleResult.ok) {
    return { success: false, error: titleResult.error, message: null }
  }

  const amountResult = validateOfferAmount(formData.get('amount'))
  if (!amountResult.ok) {
    return { success: false, error: amountResult.error, message: null }
  }

  const rawCurrency = formData.get('currency')
  const currency =
    typeof rawCurrency === 'string' ? rawCurrency.trim().toUpperCase() : ''
  if (!isAllowedCurrency(currency)) {
    return {
      success: false,
      error: 'Please select a valid currency (INR or USD).',
      message: null,
    }
  }

  const messageResult = validateOfferMessage(formData.get('message'))
  if (!messageResult.ok) {
    return { success: false, error: messageResult.error, message: null }
  }

  const rawOpportunityId = formData.get('opportunityId')
  let opportunityId: string | null = null
  if (typeof rawOpportunityId === 'string' && rawOpportunityId.trim() !== '') {
    if (!isValidUuid(rawOpportunityId)) {
      return {
        success: false,
        error: 'Invalid linked opportunity identifier.',
        message: null,
      }
    }
    opportunityId = rawOpportunityId.trim()
  }

  // Verify target exists as an athlete within RLS visibility.
  const [athleteProfileResult, targetAccountResult] = await Promise.all([
    supabase
      .from('athlete_profiles')
      .select('user_id, verification_status')
      .eq('user_id', athleteId)
      .maybeSingle<{ user_id: string; verification_status: string | null }>(),
    supabase
      .from('profiles')
      .select('id, role')
      .eq('id', athleteId)
      .maybeSingle<Pick<ProfileRow, 'id' | 'role'>>(),
  ])

  if (athleteProfileResult.error) {
    return {
      success: false,
      error: 'Unable to verify the selected athlete right now. Please try again.',
      message: null,
    }
  }

  if (!athleteProfileResult.data) {
    return {
      success: false,
      error: 'This athlete profile could not be found or is not accessible.',
      message: null,
    }
  }

  if (targetAccountResult.data && targetAccountResult.data.role !== 'athlete') {
    return {
      success: false,
      error: 'Offers can only be sent to athlete accounts.',
      message: null,
    }
  }

  // If linking an opportunity, ensure it belongs to the authenticated sponsor.
  if (opportunityId) {
    const { data: opportunity, error: oppError } = await supabase
      .from('sponsorship_opportunities')
      .select('id, sponsor_id')
      .eq('id', opportunityId)
      .eq('sponsor_id', user.id)
      .maybeSingle<{ id: string; sponsor_id: string }>()

    if (oppError) {
      return {
        success: false,
        error: 'Unable to verify the selected opportunity right now.',
        message: null,
      }
    }

    if (!opportunity) {
      return {
        success: false,
        error: 'Selected opportunity was not found in your account.',
        message: null,
      }
    }
  }

  // Guard against accidental duplicate pending offers for the same opportunity or title.
  let duplicateQuery = supabase
    .from('sponsorship_offers')
    .select('id')
    .eq('sponsor_id', user.id)
    .eq('athlete_id', athleteId)
    .eq('status', 'pending')

  if (opportunityId) {
    duplicateQuery = duplicateQuery.eq('opportunity_id', opportunityId)
  } else {
    duplicateQuery = duplicateQuery
      .is('opportunity_id', null)
      .ilike('title', titleResult.value.replace(/[\\%_]/g, '\\$&'))
  }

  const { data: existingOffer, error: duplicateCheckError } = await duplicateQuery
    .limit(1)
    .maybeSingle<{ id: string }>()

  if (duplicateCheckError) {
    return {
      success: false,
      error: 'Unable to check existing offers right now. Please try again.',
      message: null,
    }
  }

  if (existingOffer) {
    return {
      success: false,
      error: opportunityId
        ? 'You already have a pending offer to this athlete for the selected opportunity.'
        : 'You already have a pending offer to this athlete with the same title.',
      message: null,
    }
  }

  // Always derive sponsor_id from the authenticated session user.
  const { data: insertedOffer, error: insertError } = await supabase
    .from('sponsorship_offers')
    .insert({
      sponsor_id: user.id,
      athlete_id: athleteId,
      opportunity_id: opportunityId,
      title: titleResult.value,
      message: messageResult.value,
      amount: amountResult.value,
      currency,
      status: 'pending',
    })
    .select('id')
    .single<{ id: string }>()

  if (insertError) {
    if (insertError.code === '23505') {
      return {
        success: false,
        error: 'A duplicate sponsorship offer already exists for this athlete.',
        message: null,
      }
    }
    if (insertError.code === '42501') {
      return {
        success: false,
        error: 'You do not have permission to send an offer to this athlete.',
        message: null,
      }
    }
    if (insertError.code === '23503' || insertError.code === '23514') {
      return {
        success: false,
        error: 'Offer details could not be validated. Please review and try again.',
        message: null,
      }
    }
    console.error('Offer insert error:', insertError.code, insertError.message)
    return {
      success: false,
      error: 'Unable to send this sponsorship offer right now. Please try again.',
      message: null,
    }
  }

  if (insertedOffer?.id) {
    await createEventNotification(supabase, 'offer_received', insertedOffer.id)
  }

  revalidatePath(`/athletes/${athleteId}`)
  revalidatePath('/athletes')
  revalidatePath('/offers')
  revalidatePath('/athlete/offers')
  revalidatePath('/dashboard')

  return {
    success: true,
    error: null,
    message: 'Your sponsorship offer has been sent.',
  }
}
