"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorBoundary({ error, reset }: GlobalErrorProps) {
  React.useEffect(() => {
    console.error("[App Error Boundary]", error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-lg flex-col items-center justify-center px-4 py-12 text-center">
      <div className="w-full rounded-xl border-3 border-foreground bg-card p-6 sm:p-8 shadow-[6px_6px_0px_hsl(var(--shadow-color))] space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border-2 border-foreground bg-destructive text-white shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-black uppercase tracking-tight">
            Đã có lỗi xảy ra
          </h1>
          <p className="text-sm font-medium text-muted-foreground">
            Không thể tải nội dung lúc này. Vui lòng thử lại hoặc quay về bảng
            điều khiển.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Button
            type="button"
            onClick={reset}
            className="border-2 border-foreground bg-primary font-black uppercase text-black shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 cursor-pointer"
          >
            <RotateCcw className="mr-1.5 h-4 w-4" />
            Thử lại
          </Button>
          <Button
            asChild
            variant="outline"
            className="border-2 border-foreground font-black uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))]"
          >
            <Link href="/dashboard">
              <Home className="mr-1.5 h-4 w-4" />
              Về Dashboard
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
