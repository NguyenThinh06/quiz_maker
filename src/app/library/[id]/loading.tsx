export default function LibraryLoading() {
  return (
    <div
      className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6"
      aria-busy="true"
      aria-label="Đang tải thư viện câu hỏi"
    >
      <div className="rounded-xl border-3 border-foreground bg-card p-6 shadow-[4px_4px_0px_hsl(var(--shadow-color))] space-y-3">
        <div className="h-7 w-64 animate-pulse rounded bg-muted" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded bg-muted" />
        <div className="flex flex-wrap gap-2 pt-2">
          <div className="h-9 w-32 animate-pulse rounded border-2 border-foreground bg-primary/40" />
          <div className="h-9 w-36 animate-pulse rounded border-2 border-foreground/20 bg-muted" />
        </div>
      </div>

      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border-3 border-foreground bg-card p-5 shadow-[4px_4px_0px_hsl(var(--shadow-color))] space-y-3"
          >
            <div className="flex items-center gap-2">
              <div className="h-6 w-16 animate-pulse rounded border border-foreground/20 bg-muted" />
              <div className="h-6 w-28 animate-pulse rounded border border-foreground/20 bg-muted" />
            </div>
            <div className="h-5 w-4/5 animate-pulse rounded bg-muted" />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-1">
              <div className="h-10 animate-pulse rounded border-2 border-foreground/15 bg-muted" />
              <div className="h-10 animate-pulse rounded border-2 border-foreground/15 bg-muted" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
