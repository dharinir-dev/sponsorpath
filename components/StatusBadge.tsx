import { formatStatusLabel, getStatusBadgeClasses } from '@/lib/format'

type StatusBadgeProps = {
  status: string | null | undefined
  prefix?: string
  className?: string
}

export function StatusBadge({ status, prefix, className = '' }: StatusBadgeProps) {
  const classes = getStatusBadgeClasses(status)
  const label = formatStatusLabel(status)

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${classes} ${className}`}
    >
      {prefix ? `${prefix}: ${label}` : label}
    </span>
  )
}
