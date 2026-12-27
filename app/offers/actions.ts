'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { isValidUuid } from '@/lib/validation'
import type { ProfileRow } from '@/lib/types'

export type WithdrawOfferResult = {
  success: boolean
  error: string | null
  message: string | null
}

export async function withdrawOffer(offerId: string): Promise<WithdrawOfferResult> {
  if (!isValidUuid(offerId)) {
    return {
      success: false,
      error: 'Invalid offer identifier.',
      message: null,
    }
  }
  const normalizedId = offerId.trim()

  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return {
      success: false,
      error: 'Please log in to manage your sponsorship offers.',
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
      error: 'Only authenticated sponsor accounts can withdraw offers.',
      message: null,
    }
  }

  const { data: offer, error: fetchError } = await supabase
    .from('sponsorship_offers')
    .select('id, athlete_id, status')
    .eq('id', normalizedId)
    .eq('sponsor_id', user.id)
    .maybeSingle<{ id: string; athlete_id: string; status: string }>()

  if (fetchError) {
    return {
      success: false,
      error: 'Unable to verify this offer right now. Please try again.',
      message: null,
    }
  }

  if (!offer) {
    return {
      success: false,
      error: 'Sponsorship offer not found.',
      message: null,
    }
  }

  if (offer.status !== 'pending') {
    return {
      success: false,
      error: 'Only pending offers can be withdrawn.',
      message: null,
    }
  }

  // Transition pending offer to withdrawn, respecting RLS and status rules.
  const { data: updatedRows, error: updateError } = await supabase
    .from('sponsorship_offers')
    .update({ status: 'withdrawn' })
    .eq('id', normalizedId)
    .eq('sponsor_id', user.id)
    .eq('status', 'pending')
    .select('id, athlete_id, status')

  if (updateError) {
    if (updateError.code === '42501') {
      return {
        success: false,
        error: 'You do not have permission to withdraw this offer.',
        message: null,
      }
    }
    if (updateError.code === '23514') {
      return {
        success: false,
        error: 'This status change is not permitted for this offer.',
        message: null,
      }
    }
    console.error('Offer withdraw error:', updateError.code, updateError.message)
    return {
      success: false,
      error: 'Unable to withdraw this offer right now. Please try again.',
      message: null,
    }
  }

  if (!updatedRows || updatedRows.length === 0) {
    return {
      success: false,
      error:
        'This offer could not be withdrawn. It may have already been responded to or updated by the database policy.',
      message: null,
    }
  }

  revalidatePath('/offers')
  revalidatePath('/athlete/offers')
  revalidatePath(`/athletes/${offer.athlete_id}`)
  revalidatePath('/dashboard')

  return {
    success: true,
    error: null,
    message: 'Your sponsorship offer has been withdrawn.',
  }
}
