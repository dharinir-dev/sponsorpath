export default function Loading() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl animate-pulse space-y-6">
        <div className="h-36 rounded-2xl bg-slate-200" />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="h-56 rounded-2xl bg-slate-200" />
          <div className="h-96 rounded-2xl bg-slate-200 lg:col-span-2" />
        </div>
      </div>
    </div>
  )
}
