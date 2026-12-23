export default function Loading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="flex flex-col items-center gap-3 text-slate-600">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-teal-200 border-t-teal-600" />
        <p className="text-sm font-medium">
          Loading your SponsorPath dashboard...
        </p>
      </div>
    </main>
  )
}
