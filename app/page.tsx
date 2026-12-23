import Link from 'next/link'
import { SponsorPathLogo } from '@/components/SponsorPathLogo'

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Choose your role',
    description:
      'Sign up as an athlete seeking funding or a sponsor looking to support emerging sporting talent.',
  },
  {
    step: '02',
    title: 'Build your profile',
    description:
      'Athletes outline their sport, level, and funding goals. Sponsors share their company, industry, and interests.',
  },
  {
    step: '03',
    title: 'Manage from your dashboard',
    description:
      'Access a private, role-aware dashboard backed by secure authentication and row-level data protection.',
  },
]

const ATHLETE_BENEFITS = [
  'Present your sport, age group, and competition level in a structured profile.',
  'Clearly explain what funding will cover — training, equipment, or travel.',
  'Display your verification status directly inside your account dashboard.',
  'Keep your account information protected with role-based access controls.',
]

const SPONSOR_BENEFITS = [
  'Register your brand or organization with your industry and sponsorship budget range.',
  'Define the sports, levels, and grassroots initiatives aligned with your goals.',
  'Manage your sponsor identity through a dedicated, uncluttered workspace.',
  'Built on secure authentication so your organization details remain private.',
]

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <SponsorPathLogo href="/" />

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex"
          >
            <a
              href="#how-it-works"
              className="transition hover:text-slate-900"
            >
              How It Works
            </a>
            <a href="#athletes" className="transition hover:text-slate-900">
              For Athletes
            </a>
            <a href="#sponsors" className="transition hover:text-slate-900">
              For Sponsors
            </a>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/login"
              className="rounded-lg px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Login
            </Link>
            <Link
              href="/signup"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-slate-950 text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(20,184,166,0.22),transparent_48%),radial-gradient(circle_at_bottom_left,rgba(30,58,138,0.45),transparent_52%)]"
          />

          <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8 lg:py-28">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <span className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-400/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-teal-200">
                  Sports Sponsorship Platform
                </span>

                <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
                  Connecting athletic talent with purposeful sponsorship.
                </h1>

                <p className="mt-6 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
                  SponsorPath helps athletes present their journey and funding
                  needs clearly — and gives sponsors a structured place to
                  define what kind of sporting talent they want to back.
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Link
                    href="/signup?role=athlete"
                    className="inline-flex items-center justify-center rounded-lg bg-teal-500 px-6 py-3 text-sm font-semibold text-slate-950 shadow-sm transition hover:bg-teal-400"
                  >
                    Join as an Athlete
                  </Link>
                  <Link
                    href="/signup?role=sponsor"
                    className="inline-flex items-center justify-center rounded-lg border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                  >
                    Join as a Sponsor
                  </Link>
                </div>

                <p className="mt-5 text-sm text-slate-400">
                  Already registered?{' '}
                  <Link
                    href="/login"
                    className="font-semibold text-teal-300 hover:text-teal-200 hover:underline"
                  >
                    Log in to your dashboard
                  </Link>
                </p>
              </div>

              <div className="lg:col-span-5">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                  <Link
                    href="/signup?role=athlete"
                    className="group rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur transition hover:border-teal-400/50 hover:bg-white/10"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/20 text-teal-300">
                        <svg
                          className="h-5 w-5"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
                        </svg>
                      </span>
                      <span className="text-xs font-semibold text-teal-300 transition group-hover:translate-x-0.5">
                        Get started →
                      </span>
                    </div>
                    <h2 className="mt-4 text-lg font-semibold text-white">
                      For Athletes
                    </h2>
                    <p className="mt-1.5 text-sm leading-6 text-slate-300">
                      Create your sporting profile with your discipline,
                      competition level, and funding goals.
                    </p>
                  </Link>

                  <Link
                    href="/signup?role=sponsor"
                    className="group rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur transition hover:border-teal-400/50 hover:bg-white/10"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/20 text-blue-200">
                        <svg
                          className="h-5 w-5"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <rect x="2" y="7" width="20" height="14" rx="2" />
                          <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
                        </svg>
                      </span>
                      <span className="text-xs font-semibold text-teal-300 transition group-hover:translate-x-0.5">
                        Get started →
                      </span>
                    </div>
                    <h2 className="mt-4 text-lg font-semibold text-white">
                      For Sponsors
                    </h2>
                    <p className="mt-1.5 text-sm leading-6 text-slate-300">
                      Register your organization with your industry, budget
                      range, and sponsorship focus areas.
                    </p>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="border-b border-slate-200 bg-slate-50 py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-wider text-teal-700">
                How It Works
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                A clear starting point for both sides of sponsorship
              </h2>
              <p className="mt-3 text-slate-600">
                Get set up with a role-specific account in minutes.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {HOW_IT_WORKS_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-teal-300">
                    {item.step}
                  </span>
                  <h3 className="mt-5 text-lg font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Benefits */}
        <section className="py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-8 lg:grid-cols-2">
              <article
                id="athletes"
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-8 shadow-sm"
              >
                <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800">
                  For Athletes
                </span>
                <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
                  Showcase your journey and funding goals
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Organize the details sponsors need to understand your sport,
                  commitment, and goals.
                </p>

                <ul className="mt-6 flex-1 space-y-3.5 text-sm text-slate-700">
                  {ATHLETE_BENEFITS.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700 ring-1 ring-teal-200">
                        <svg
                          className="h-3.5 w-3.5"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.25 7.3a1 1 0 0 1-1.42 0l-3.75-3.78a1 1 0 1 1 1.42-1.408l3.04 3.065 6.54-6.585a1 1 0 0 1 1.414-.006Z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </span>
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-8">
                  <Link
                    href="/signup?role=athlete"
                    className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                  >
                    Create Athlete Account
                  </Link>
                </div>
              </article>

              <article
                id="sponsors"
                className="flex flex-col rounded-2xl border border-teal-200 bg-teal-50/40 p-8 shadow-sm"
              >
                <span className="w-fit rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-900">
                  For Sponsors
                </span>
                <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
                  Structure your sporting support strategy
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Establish your company profile and highlight the sports and
                  communities you want to support.
                </p>

                <ul className="mt-6 flex-1 space-y-3.5 text-sm text-slate-700">
                  {SPONSOR_BENEFITS.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-teal-700 ring-1 ring-teal-200">
                        <svg
                          className="h-3.5 w-3.5"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.25 7.3a1 1 0 0 1-1.42 0l-3.75-3.78a1 1 0 1 1 1.42-1.408l3.04 3.065 6.54-6.585a1 1 0 0 1 1.414-.006Z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </span>
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-8">
                  <Link
                    href="/signup?role=sponsor"
                    className="inline-flex items-center justify-center rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700"
                  >
                    Create Sponsor Account
                  </Link>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* CTA Banner */}
        <section className="px-4 pb-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl rounded-3xl bg-slate-900 px-6 py-14 text-center text-white shadow-sm sm:px-12">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Ready to get started with SponsorPath?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
              Create your athlete or sponsor account today and manage your
              profile from a secure, role-aware dashboard.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center rounded-lg bg-teal-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-teal-400"
              >
                Create an Account
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center rounded-lg border border-white/20 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Login
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-600 sm:flex-row sm:px-6 lg:px-8">
          <SponsorPathLogo href="/" size="sm" />

          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link href="/signup?role=athlete" className="hover:text-slate-900">
              Athletes
            </Link>
            <Link href="/signup?role=sponsor" className="hover:text-slate-900">
              Sponsors
            </Link>
            <Link href="/login" className="hover:text-slate-900">
              Login
            </Link>
            <Link href="/signup" className="hover:text-slate-900">
              Sign Up
            </Link>
          </div>

          <p className="text-xs text-slate-500">
            &copy; <CopyrightYear /> SponsorPath
          </p>
        </div>
      </footer>
    </div>
  )
}

async function CopyrightYear() {
  'use cache'
  return new Date().getFullYear()
}
