import Link from 'next/link'

type SponsorPathLogoProps = {
  href?: string
  variant?: 'light' | 'dark'
  size?: 'sm' | 'md'
}

export function SponsorPathLogo({
  href = '/',
  variant = 'dark',
  size = 'md',
}: SponsorPathLogoProps) {
  const textColor = variant === 'light' ? 'text-white' : 'text-slate-900'
  const accentColor = variant === 'light' ? 'text-teal-300' : 'text-teal-600'
  const iconSize = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9'
  const fontSize = size === 'sm' ? 'text-lg' : 'text-xl'

  const content = (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`flex ${iconSize} items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 to-teal-600 text-white shadow-sm ring-1 ring-white/10`}
      >
        <svg
          className="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 17L10 11L13.5 14.5L20 7"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M15 7H20V12"
            stroke="#5eead4"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className={`${fontSize} font-bold tracking-tight ${textColor}`}>
        Sponsor<span className={accentColor}>Path</span>
      </span>
    </span>
  )

  if (!href) {
    return content
  }

  return (
    <Link href={href} className="inline-flex items-center focus:outline-none">
      {content}
    </Link>
  )
}
