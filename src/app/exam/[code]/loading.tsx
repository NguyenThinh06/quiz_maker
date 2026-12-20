export default function ExamLoading() {
  return (
    <div
      className="mx-auto flex min-h-[85vh] max-w-2xl flex-col justify-center px-4 py-8"
      aria-busy="true"
      aria-label="Đang tải bài kiểm tra"
    >
      <div className="rounded-2xl border-3 border-foreground bg-card p-6 sm:p-8 shadow-[6px_6px_0px_hsl(var(--shadow-color))] space-y-6">
        <div className="flex flex-col items-center space-y-3 border-b-2 border-foreground/20 pb-5">
          <div className="h-14 w-14 animate-pulse rounded-xl border-2 border-foreground bg-primary/40" />
          <div className="h-8 w-64 animate-pulse rounded bg-muted" />
          <div className="h-4 w-48 animate-pulse rounded bg-muted" />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="h-16 animate-pulse rounded-lg border-2 border-foreground/20 bg-muted" />
          <div className="h-16 animate-pulse rounded-lg border-2 border-foreground/20 bg-muted" />
          <div className="h-16 animate-pulse rounded-lg border-2 border-foreground/20 bg-muted" />
        </div>
        <div className="h-12 w-full animate-pulse rounded border-2 border-foreground bg-primary/40" />
      </div>
    </div>
  );
}
