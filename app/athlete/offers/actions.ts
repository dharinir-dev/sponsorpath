'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createEventNotification } from '@/lib/notifications'
import { isValidUuid } from '@/lib/validation'
import type { ProfileRow } from '@/lib/types'

export type OfferDecision = 'accepted' | 'rejected'

export type OfferResponseResult = {
  success: boolean
  error: string | null
  message: string | null
}

function isOfferDecision(value: string): value is OfferDecision {
  return value === 'accepted' || value === 'rejected'
}

export async function respondToOffer(
  offerId: string,
  decision: OfferDecision
): Promise<OfferResponseResult> {
  if (!isValidUuid(offerId)) {
    return {
      success: false,
      error: 'Invalid offer identifier.',
      message: null,
    }
  }
  if (!isOfferDecision(decision)) {
    return {
      success: false,
      error: 'Invalid offer response.',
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
      error: 'Please log in to respond to sponsorship offers.',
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
      error: 'Only authenticated athlete accounts can respond to offers.',
      message: null,
    }
  }

  // Derive athlete_id strictly from the authenticated user.
  const { data: offer, error: fetchError } = await supabase
    .from('sponsorship_offers')
    .select('id, status')
    .eq('id', normalizedId)
    .eq('athlete_id', user.id)
    .maybeSingle<{ id: string; status: string }>()

  if (fetchError) {
    return {
      success: false,
      error: 'Unable to verify this sponsorship offer right now. Please try again.',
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
      error: 'Only pending offers can be accepted or rejected.',
      message: null,
    }
  }

  // Only update status — never modify amount, sponsor_id, athlete_id, title, or message.
  const { data: updatedRows, error: updateError } = await supabase
    .from('sponsorship_offers')
    .update({ status: decision })
    .eq('id', normalizedId)
    .eq('athlete_id', user.id)
    .eq('status', 'pending')
    .select('id, status')

  if (updateError) {
    if (updateError.code === '42501') {
      return {
        success: false,
        error:
          'You do not have permission to update this offer under current database policies.',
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
    console.error('Offer response error:', updateError.code, updateError.message)
    return {
      success: false,
      error: 'Unable to update this offer right now. Please try again.',
      message: null,
    }
  }

  if (!updatedRows || updatedRows.length === 0) {
    return {
      success: false,
      error:
        'This offer could not be updated. It may have been withdrawn, already responded to, or blocked by a database policy.',
      message: null,
    }
  }

  await createEventNotification(
    supabase,
    decision === 'accepted' ? 'offer_accepted' : 'offer_rejected',
    normalizedId
  )

  revalidatePath('/athlete/offers')
  revalidatePath('/offers')
  revalidatePath(`/athletes/${user.id}`)
  revalidatePath('/dashboard')

  return {
    success: true,
    error: null,
    message:
      decision === 'accepted'
        ? 'You have accepted this sponsorship offer.'
        : 'You have rejected this sponsorship offer.',
  }
}
