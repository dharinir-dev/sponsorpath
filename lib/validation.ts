import type { CurrencyCode } from './types'

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const ALLOWED_CURRENCIES: readonly CurrencyCode[] = ['INR', 'USD']

export function isValidUuid(value: string | null | undefined): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value.trim())
}

export function isAllowedCurrency(value: string): value is CurrencyCode {
  return value === 'INR' || value === 'USD'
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
