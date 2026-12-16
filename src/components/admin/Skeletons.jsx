const bar = "animate-pulse rounded-md bg-ink/[0.07]";

/** Placeholder rows for a list or grid while data loads. Use instead of a "Loading..." line. */
export function ListSkeleton({ rows = 4, columns = 1, label = "Loading" }) {
  return (
    <div role="status" aria-label={label} className={`grid gap-3 ${columns === 2 ? "lg:grid-cols-2" : ""}`}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 rounded-2xl bg-surface p-4 ring-1 ring-ink/[0.06]">
          <div className={`h-11 w-11 shrink-0 rounded-full ${bar}`} />
          <div className="flex-1 space-y-2">
            <div className={`h-4 w-2/5 ${bar}`} />
            <div className={`h-3 w-3/5 ${bar}`} />
          </div>
          <div className={`hidden h-8 w-24 sm:block ${bar}`} />
        </div>
      ))}
    </div>
  );
}

/** Whole-dashboard placeholder while the session loads: sidebar, header and a few cards. */
export function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="fixed inset-0 z-50 flex bg-paper">
      <div className="hidden w-60 shrink-0 space-y-3 border-r border-ink/10 p-5 md:block">
        <div className={`mb-6 h-8 w-32 ${bar}`} />
        {Array.from({ length: 8 }).map((_, i) => <div key={i} className={`h-9 w-full ${bar}`} />)}
      </div>
      <div className="flex-1 space-y-6 p-6 md:p-8">
        <div className={`h-8 w-48 ${bar}`} />
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className={`h-28 ${bar}`} />)}
        </div>
        <ListSkeleton rows={4} />
      </div>
    </div>
  );
}
