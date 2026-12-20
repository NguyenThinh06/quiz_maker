export default function DashboardLoading() {
  return (
    <div
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6"
      aria-busy="true"
      aria-label="Đang tải bảng điều khiển"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-8 w-56 animate-pulse rounded border-2 border-foreground/20 bg-muted" />
          <div className="h-4 w-72 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-10 w-40 animate-pulse rounded border-2 border-foreground bg-primary/40" />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-lg border-3 border-foreground bg-card p-4 shadow-[4px_4px_0px_hsl(var(--shadow-color))]"
          >
            <div className="h-3 w-20 rounded bg-muted mb-3" />
            <div className="h-7 w-12 rounded bg-muted" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-44 animate-pulse rounded-lg border-3 border-foreground bg-card p-5 shadow-[4px_4px_0px_hsl(var(--shadow-color))] space-y-3"
          >
            <div className="h-5 w-3/4 rounded bg-muted" />
            <div className="h-4 w-1/2 rounded bg-muted" />
            <div className="h-4 w-full rounded bg-muted mt-4" />
            <div className="h-9 w-full rounded border-2 border-foreground/20 bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}
