export default function HomeLoading() {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="mx-auto max-w-6xl space-y-10 px-4 py-6 sm:space-y-12 sm:px-6 sm:py-8 lg:px-8"
    >
      <span className="sr-only">Loading hardware catalog…</span>

      {/* Compact Hero skeleton */}
      <div className="rounded-2xl border border-[#e2e8f0] bg-white px-5 py-6 sm:px-7 sm:py-7 lg:px-8">
        <div className="max-w-2xl space-y-3 animate-pulse">
          <div className="h-3 w-40 rounded bg-slate-200/80" />
          <div className="h-8 w-3/4 rounded-lg bg-slate-200/80 sm:h-9" />
          <div className="h-4 w-full max-w-xl rounded bg-slate-200/60" />
        </div>
      </div>

      {/* Hardware Catalog skeleton */}
      <div className="space-y-6">
        <div className="flex flex-col gap-2 border-b border-[#e2e8f0] pb-5 sm:flex-row sm:items-end sm:justify-between animate-pulse">
          <div className="space-y-2">
            <div className="h-7 w-48 rounded-lg bg-slate-200/80" />
            <div className="h-4 w-72 max-w-full rounded bg-slate-200/60" />
          </div>
          <div className="h-3.5 w-28 rounded bg-slate-200/60" />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="flex flex-col rounded-2xl border border-[#e2e8f0] bg-white p-4 animate-pulse"
            >
              <div className="aspect-[4/3] w-full rounded-xl bg-slate-100" />
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="h-3 w-24 rounded bg-slate-200/70" />
                  <div className="h-4 w-28 rounded bg-slate-200/80" />
                </div>
                <div className="h-5 w-2/3 rounded bg-slate-200/80" />
                <div className="h-3 w-1/2 rounded bg-slate-200/60" />
                <div className="space-y-2 border-t border-[#f1f5f9] pt-3">
                  <div className="h-3 w-full rounded bg-slate-200/60" />
                  <div className="h-3 w-5/6 rounded bg-slate-200/60" />
                  <div className="h-3 w-4/5 rounded bg-slate-200/60" />
                </div>
                <div className="h-3.5 w-32 rounded bg-blue-100" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
