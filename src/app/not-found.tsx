import Link from "next/link";
import { ArrowLeft, BookOpen, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[75vh] max-w-lg flex-col items-center justify-center px-4 py-12 text-center">
      <div className="w-full rounded-xl border-3 border-foreground bg-card p-6 sm:p-8 shadow-[6px_6px_0px_hsl(var(--shadow-color))] space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border-2 border-foreground bg-primary text-black shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
          <SearchX className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <p className="font-mono text-sm font-black uppercase tracking-wider text-muted-foreground">
            Lỗi 404
          </p>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
            Không tìm thấy trang
          </h1>
          <p className="text-sm font-medium text-muted-foreground">
            Đường dẫn bạn truy cập không tồn tại hoặc đã bị xóa.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Button
            asChild
            className="border-2 border-foreground bg-primary font-black uppercase text-black shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
          >
            <Link href="/dashboard">
              <BookOpen className="mr-1.5 h-4 w-4" />
              Vào Dashboard
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="border-2 border-foreground font-black uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))]"
          >
            <Link href="/">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Trang chủ
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
