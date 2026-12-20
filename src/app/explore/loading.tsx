export default function ExploreLoading() {
  return (
    <div
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6"
      aria-busy="true"
      aria-label="Đang tải kho đề cộng đồng"
    >
      <div className="space-y-2">
        <div className="h-8 w-72 animate-pulse rounded bg-muted" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded bg-muted" />
      </div>

      <div className="h-11 w-full max-w-md animate-pulse rounded border-2 border-foreground bg-card" />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-48 animate-pulse rounded-xl border-3 border-foreground bg-card p-5 shadow-[4px_4px_0px_hsl(var(--shadow-color))] space-y-3"
          >
            <div className="h-5 w-2/3 rounded bg-muted" />
            <div className="h-4 w-24 rounded bg-primary/40" />
            <div className="h-4 w-full rounded bg-muted" />
            <div className="h-9 w-full rounded border-2 border-foreground/20 bg-muted mt-4" />
          </div>
        ))}
      </div>
    </div>
  );
}
