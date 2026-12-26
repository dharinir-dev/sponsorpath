export default function Loading() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl animate-pulse space-y-6">
        <div className="h-36 rounded-2xl bg-slate-200" />
        <div className="flex gap-2">
          <div className="h-10 w-24 rounded-full bg-slate-200" />
          <div className="h-10 w-28 rounded-full bg-slate-200" />
          <div className="h-10 w-28 rounded-full bg-slate-200" />
          <div className="h-10 w-28 rounded-full bg-slate-200" />
        </div>
        <div className="space-y-4">
          <div className="h-60 rounded-2xl bg-slate-200" />
          <div className="h-60 rounded-2xl bg-slate-200" />
        </div>
      </div>
    </div>
  )
}
