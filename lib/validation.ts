import type { ApplicationStatus, CurrencyCode, OfferStatus } from './types'

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const ALLOWED_CURRENCIES: readonly CurrencyCode[] = ['INR', 'USD']

export const ALLOWED_APPLICATION_STATUSES: readonly ApplicationStatus[] = [
  'pending',
  'accepted',
  'rejected',
  'withdrawn',
]

export const ALLOWED_OFFER_STATUSES: readonly OfferStatus[] = [
  'pending',
  'accepted',
  'rejected',
  'withdrawn',
]

export const APPLICATION_MESSAGE_MAX_LENGTH = 1000
export const OFFER_TITLE_MAX_LENGTH = 120
export const OFFER_MESSAGE_MAX_LENGTH = 1000

export const ATHLETE_AGE_GROUPS = [
  'Under 18',
  '18-23',
  '24-30',
  'Above 30',
] as const

export const ATHLETE_LEVELS = ['District', 'State', 'National'] as const

export const SPONSOR_BUDGET_RANGES = [
  'Under $1,000',
  '$1,000 - $5,000',
  '$5,000 - $25,000',
  'Above $25,000',
] as const

export const OPPORTUNITY_TITLE_MAX_LENGTH = 120
export const OPPORTUNITY_DESCRIPTION_MAX_LENGTH = 2000
export const OPPORTUNITY_SPORT_MAX_LENGTH = 60
export const OPPORTUNITY_LOCATION_MAX_LENGTH = 100
export const OPPORTUNITY_REQUIREMENTS_MAX_LENGTH = 2000

export function isValidUuid(value: string | null | undefined): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value.trim())
}

export function isAllowedCurrency(value: string): value is CurrencyCode {
  return value === 'INR' || value === 'USD'
}

export function isApplicationStatus(value: string): value is ApplicationStatus {
  return (ALLOWED_APPLICATION_STATUSES as readonly string[]).includes(value)
}

export function validateApplicationMessage(raw: FormDataEntryValue | null):
  | { ok: true; value: string }
  | { ok: false; error: string } {
  if (raw === null) {
    return { ok: true, value: '' }
  }
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Application message must be valid text.' }
  }
  const trimmed = raw.trim()
  if (trimmed.length > APPLICATION_MESSAGE_MAX_LENGTH) {
    return {
      ok: false,
      error: `Application message must be ${APPLICATION_MESSAGE_MAX_LENGTH} characters or fewer.`,
    }
  }
  return { ok: true, value: trimmed }
}

export function isOfferStatus(value: string): value is OfferStatus {
  return (ALLOWED_OFFER_STATUSES as readonly string[]).includes(value)
}

export function validateOfferTitle(raw: FormDataEntryValue | null):
  | { ok: true; value: string }
  | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Please enter a title for your offer.' }
  }
  const trimmed = raw.trim()
  if (!trimmed) {
    return { ok: false, error: 'Please enter a title for your offer.' }
  }
  if (trimmed.length > OFFER_TITLE_MAX_LENGTH) {
    return {
      ok: false,
      error: `Offer title must be ${OFFER_TITLE_MAX_LENGTH} characters or fewer.`,
    }
  }
  return { ok: true, value: trimmed }
}

export function validateOfferAmount(raw: FormDataEntryValue | null):
  | { ok: true; value: number }
  | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Please enter a valid offer amount.' }
  }
  const trimmed = raw.trim()
  if (!trimmed) {
    return { ok: false, error: 'Please enter an offer amount.' }
  }
  // Reject non-numeric formats (like "100abc" or hex literals)
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    const parsedCheck = Number(trimmed)
    if (Number.isFinite(parsedCheck) && parsedCheck < 0) {
      return { ok: false, error: 'Offer amount cannot be negative.' }
    }
    return {
      ok: false,
      error: 'Please enter a valid non-negative amount (up to 2 decimal places).',
    }
  }
  const numeric = Number(trimmed)
  if (!Number.isFinite(numeric) || numeric < 0) {
    return { ok: false, error: 'Offer amount must be a valid non-negative number.' }
  }
  if (numeric > 1_000_000_000) {
    return { ok: false, error: 'Offer amount exceeds the maximum supported value.' }
  }
  return { ok: true, value: numeric }
}

export function validateOfferMessage(raw: FormDataEntryValue | null):
  | { ok: true; value: string }
  | { ok: false; error: string } {
  if (raw === null) {
    return { ok: true, value: '' }
  }
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Offer message must be valid text.' }
  }
  const trimmed = raw.trim()
  if (trimmed.length > OFFER_MESSAGE_MAX_LENGTH) {
    return {
      ok: false,
      error: `Offer message must be ${OFFER_MESSAGE_MAX_LENGTH} characters or fewer.`,
    }
  }
  return { ok: true, value: trimmed }
}

export function sanitizeSearchInput(
  value: string | string[] | undefined,
  maxLength = 100
): string {
  const raw = Array.isArray(value) ? value[0] : value
  if (!raw) return ''
  return raw.trim().slice(0, maxLength)
}

/**
 * Escapes PostgREST LIKE wildcard characters so user input is matched literally.
 */
export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&')
}

export function validateOptionalText(
  raw: FormDataEntryValue | null,
  fieldLabel: string,
  maxLength: number
): { ok: true; value: string | null } | { ok: false; error: string } {
  if (raw === null) return { ok: true, value: null }
  if (typeof raw !== 'string') {
    return { ok: false, error: `${fieldLabel} must be valid text.` }
  }
  const trimmed = raw.trim()
  if (!trimmed) return { ok: true, value: null }
  if (trimmed.length > maxLength) {
    return {
      ok: false,
      error: `${fieldLabel} must be ${maxLength} characters or fewer.`,
    }
  }
  return { ok: true, value: trimmed }
}

export function validateRequiredText(
  raw: FormDataEntryValue | null,
  fieldLabel: string,
  maxLength: number
): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: `Please enter a valid ${fieldLabel.toLowerCase()}.` }
  }
  const trimmed = raw.trim()
  if (!trimmed) {
    return { ok: false, error: `${fieldLabel} is required.` }
  }
  if (trimmed.length > maxLength) {
    return {
      ok: false,
      error: `${fieldLabel} must be ${maxLength} characters or fewer.`,
    }
  }
  return { ok: true, value: trimmed }
}

export function validateOptionalBudgetAmount(
  raw: FormDataEntryValue | null,
  fieldLabel: string
): { ok: true; value: number | null } | { ok: false; error: string } {
  if (raw === null) return { ok: true, value: null }
  if (typeof raw !== 'string') {
    return { ok: false, error: `${fieldLabel} must be a valid number.` }
  }
  const trimmed = raw.trim()
  if (!trimmed) return { ok: true, value: null }
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    const parsedCheck = Number(trimmed)
    if (Number.isFinite(parsedCheck) && parsedCheck < 0) {
      return { ok: false, error: `${fieldLabel} cannot be negative.` }
    }
    return {
      ok: false,
      error: `${fieldLabel} must be a valid non-negative number.`,
    }
  }
  const numeric = Number(trimmed)
  if (!Number.isFinite(numeric) || numeric < 0) {
    return { ok: false, error: `${fieldLabel} must be a non-negative number.` }
  }
  if (numeric > 1_000_000_000) {
    return { ok: false, error: `${fieldLabel} exceeds the maximum supported value.` }
  }
  return { ok: true, value: numeric }
}

export type ValidatedOpportunityInput = {
  title: string
  description: string
  sport: string
  location: string | null
  budget_min: number | null
  budget_max: number | null
  currency: CurrencyCode
  requirements: string | null
}

export function validateOpportunityFormData(
  formData: FormData
):
  | { ok: true; data: ValidatedOpportunityInput }
  | { ok: false; error: string } {
  const titleRes = validateRequiredText(
    formData.get('title'),
    'Title',
    OPPORTUNITY_TITLE_MAX_LENGTH
  )
  if (!titleRes.ok) return titleRes

  const descriptionRes = validateRequiredText(
    formData.get('description'),
    'Description',
    OPPORTUNITY_DESCRIPTION_MAX_LENGTH
  )
  if (!descriptionRes.ok) return descriptionRes

  const sportRes = validateRequiredText(
    formData.get('sport'),
    'Sport',
    OPPORTUNITY_SPORT_MAX_LENGTH
  )
  if (!sportRes.ok) return sportRes

  const locationRes = validateOptionalText(
    formData.get('location'),
    'Location',
    OPPORTUNITY_LOCATION_MAX_LENGTH
  )
  if (!locationRes.ok) return locationRes

  const budgetMinRes = validateOptionalBudgetAmount(
    formData.get('budget_min'),
    'Minimum budget'
  )
  if (!budgetMinRes.ok) return budgetMinRes

  const budgetMaxRes = validateOptionalBudgetAmount(
    formData.get('budget_max'),
    'Maximum budget'
  )
  if (!budgetMaxRes.ok) return budgetMaxRes

  if (
    budgetMinRes.value !== null &&
    budgetMaxRes.value !== null &&
    budgetMaxRes.value < budgetMinRes.value
  ) {
    return {
      ok: false,
      error: 'Maximum budget cannot be lower than minimum budget.',
    }
  }

  const rawCurrency = formData.get('currency')
  const currency =
    typeof rawCurrency === 'string' ? rawCurrency.trim().toUpperCase() : ''
  if (!isAllowedCurrency(currency)) {
    return { ok: false, error: 'Please select a valid currency (INR or USD).' }
  }

  const requirementsRes = validateOptionalText(
    formData.get('requirements'),
    'Requirements',
    OPPORTUNITY_REQUIREMENTS_MAX_LENGTH
  )
  if (!requirementsRes.ok) return requirementsRes

  return {
    ok: true,
    data: {
      title: titleRes.value,
      description: descriptionRes.value,
      sport: sportRes.value,
      location: locationRes.value,
      budget_min: budgetMinRes.value,
      budget_max: budgetMaxRes.value,
      currency,
      requirements: requirementsRes.value,
    },
  }
}
