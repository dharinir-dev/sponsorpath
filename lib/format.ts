const NUMBER_FORMATTERS: Record<string, Intl.NumberFormat> = {
  INR: new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }),
  USD: new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }),
}

export function normalizeCurrency(currency: string | null | undefined): 'INR' | 'USD' {
  return currency?.toUpperCase() === 'USD' ? 'USD' : 'INR'
}

export function formatCurrencyAmount(
  amount: number | string | null | undefined,
  currency: string | null | undefined = 'INR'
): string {
  if (amount === null || amount === undefined || String(amount).trim() === '') {
    return 'Not specified'
  }

  const numeric = Number(amount)
  const code = normalizeCurrency(currency)
  if (!Number.isFinite(numeric)) {
    return `${code} ${String(amount)}`
  }

  const symbol = code === 'USD' ? '$' : '₹'
  return `${symbol}${NUMBER_FORMATTERS[code].format(numeric)} ${code}`
}

export function formatBudgetRange(
  min: number | string | null | undefined,
  max: number | string | null | undefined,
  currency: string | null | undefined = 'INR'
): string {
  const hasMin = min !== null && min !== undefined && String(min).trim() !== ''
  const hasMax = max !== null && max !== undefined && String(max).trim() !== ''

  if (!hasMin && !hasMax) {
    return 'Budget not specified'
  }

  const code = normalizeCurrency(currency)
  const symbol = code === 'USD' ? '$' : '₹'
  const formatter = NUMBER_FORMATTERS[code]

  const minVal = hasMin ? Number(min) : NaN
  const maxVal = hasMax ? Number(max) : NaN

  if (hasMin && hasMax && Number.isFinite(minVal) && Number.isFinite(maxVal)) {
    if (minVal === maxVal) {
      return `${symbol}${formatter.format(minVal)} ${code}`
    }
    return `${symbol}${formatter.format(minVal)} – ${symbol}${formatter.format(maxVal)} ${code}`
  }

  if (hasMin && Number.isFinite(minVal)) {
    return `From ${symbol}${formatter.format(minVal)} ${code}`
  }

  if (hasMax && Number.isFinite(maxVal)) {
    return `Up to ${symbol}${formatter.format(maxVal)} ${code}`
  }

  return 'Budget not specified'
}

export function formatDate(
  dateString: string | null | undefined,
  options: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }
): string {
  if (!dateString) return 'Not available'
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return 'Not available'
  return new Intl.DateTimeFormat('en-IN', options).format(date)
}

export function formatStatusLabel(status: string | null | undefined): string {
  if (!status) return 'Pending'
  return status
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

export function getStatusBadgeClasses(status: string | null | undefined): string {
  const normalized = (status ?? '').toLowerCase()

  switch (normalized) {
    case 'open':
    case 'accepted':
    case 'verified':
    case 'approved':
      return 'bg-teal-50 text-teal-800 ring-teal-200'
    case 'pending':
      return 'bg-amber-50 text-amber-800 ring-amber-200'
    case 'rejected':
      return 'bg-red-50 text-red-700 ring-red-200'
    case 'withdrawn':
    case 'closed':
    case 'unverified':
      return 'bg-slate-100 text-slate-700 ring-slate-200'
    default:
      return 'bg-slate-100 text-slate-700 ring-slate-200'
  }
}
