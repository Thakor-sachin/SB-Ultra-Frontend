export default function DeviceDetailLoading() {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="mx-auto max-w-6xl space-y-10 px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
    >
      <span className="sr-only">Loading device specifications…</span>

      {/* Breadcrumb skeleton */}
      <div className="flex items-center gap-2 animate-pulse">
        <div className="h-3.5 w-10 rounded bg-slate-200/70" />
        <div className="h-3 w-3 rounded bg-slate-200/50" />
        <div className="h-3.5 w-20 rounded bg-slate-200/70" />
        <div className="h-3 w-3 rounded bg-slate-200/50" />
        <div className="h-3.5 w-36 rounded bg-slate-200/80" />
      </div>

      {/* Studio spec-card hero skeleton */}
      <div className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white p-5 sm:p-7 lg:p-8 animate-pulse">
        <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="h-[300px] rounded-xl bg-slate-100 sm:h-[340px] lg:col-span-4 lg:h-full lg:min-h-[360px]" />

          <div className="flex flex-col justify-between gap-6 lg:col-span-8">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="h-5 w-24 rounded-full bg-slate-200/70" />
                  <div className="h-3.5 w-28 rounded bg-slate-200/60" />
                </div>
                <div className="h-6 w-32 rounded bg-slate-200/80" />
              </div>
              <div className="h-9 w-2/3 rounded-lg bg-slate-200/80" />
              <div className="h-4 w-5/6 rounded bg-slate-200/60" />
              <div className="flex gap-4 pt-1">
                <div className="h-3.5 w-36 rounded bg-slate-200/60" />
                <div className="h-3.5 w-16 rounded bg-slate-200/60" />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3"
                >
                  <div className="h-9 w-9 shrink-0 rounded-full bg-slate-200/70" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-2.5 w-16 rounded bg-slate-200/60" />
                    <div className="h-4 w-4/5 rounded bg-slate-200/80" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Detailed 2-column spec grid skeleton */}
      <div className="space-y-4">
        <div className="space-y-2 animate-pulse">
          <div className="h-7 w-44 rounded-lg bg-slate-200/80" />
          <div className="h-4 w-64 rounded bg-slate-200/60" />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="rounded-2xl border border-[#e2e8f0] bg-white p-5 sm:p-6 animate-pulse"
            >
              <div className="flex items-center gap-3 border-b border-[#e2e8f0] pb-4">
                <div className="h-10 w-10 rounded-full bg-slate-200/70" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-5 w-32 rounded bg-slate-200/80" />
                  <div className="h-3 w-3/4 rounded bg-slate-200/60" />
                </div>
              </div>
              <div className="mt-4 space-y-3">
                <div className="h-4 w-full rounded bg-slate-200/60" />
                <div className="h-4 w-11/12 rounded bg-slate-200/60" />
                <div className="h-4 w-5/6 rounded bg-slate-200/60" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
