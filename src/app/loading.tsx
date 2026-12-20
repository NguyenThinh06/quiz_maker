export default function Loading() {
  return (
    <div
      className="flex min-h-[60vh] items-center justify-center px-4 py-12"
      aria-busy="true"
      aria-label="Đang tải trang"
    >
      <div className="w-full max-w-md rounded-xl border-3 border-foreground bg-card p-6 shadow-[4px_4px_0px_hsl(var(--shadow-color))] space-y-4">
        <div className="h-6 w-2/3 animate-pulse rounded border-2 border-foreground/20 bg-muted" />
        <div className="space-y-2.5">
          <div className="h-4 w-full animate-pulse rounded bg-muted" />
          <div className="h-4 w-5/6 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-10 w-1/2 animate-pulse rounded border-2 border-foreground/20 bg-primary/40" />
      </div>
    </div>
  );
}
