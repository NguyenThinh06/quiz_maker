"use client";

import * as React from "react";
import Link from "next/link";
import { BookOpen, LogIn, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function DashboardAuthDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-destructive mb-1">
            <ShieldAlert className="h-6 w-6 text-destructive" />
            <span className="text-xs font-black uppercase tracking-wider text-destructive">
              Bảo mật &amp; Quyền truy cập
            </span>
          </div>
          <DialogTitle className="text-2xl font-black uppercase tracking-tight">
            Yêu cầu đăng nhập
          </DialogTitle>
          <DialogDescription className="text-sm font-medium text-foreground/80 leading-relaxed pt-2">
            Bạn phải đăng nhập để sử dụng tính năng này! Vui lòng đăng nhập với
            tài khoản của bạn để tạo đề, tải tài liệu hoặc tham gia kiểm tra.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="mt-6 flex-col sm:flex-row gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="w-full sm:w-auto border-2 border-foreground font-bold"
          >
            Để sau
          </Button>
          <Button
            asChild
            className="w-full sm:w-auto bg-primary text-black font-black uppercase border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
          >
            <Link href="/login">
              <LogIn className="mr-2 h-4 w-4" />
              Đăng nhập ngay
            </Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface SelectLibraryOption {
  id: string;
  name: string;
  topic?: string | null;
  _count?: { questions: number };
}

export function DashboardSelectLibraryDialog<T extends SelectLibraryOption>({
  open,
  onOpenChange,
  libraries,
  onSelectLibrary,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  libraries: T[];
  onSelectLibrary: (lib: T) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-black uppercase flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" />
            Chọn thư viện để tạo bài kiểm tra
          </DialogTitle>
          <DialogDescription className="text-xs font-semibold text-muted-foreground">
            Chọn một thư viện có sẵn câu hỏi để tạo bài kiểm tra riêng biệt có
            tính giờ và mã chia sẻ.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 max-h-72 overflow-y-auto py-2">
          {libraries.map((lib) => {
            const qCount = lib._count?.questions ?? 0;
            return (
              <div
                key={lib.id}
                onClick={() => {
                  if (qCount === 0) {
                    toast.error(
                      "Thư viện này chưa có câu hỏi. Hãy thêm câu hỏi trước!",
                    );
                    return;
                  }
                  onSelectLibrary(lib);
                }}
                className={`p-3 border-2 border-foreground bg-background rounded shadow-[2px_2px_0px_hsl(var(--shadow-color))] flex items-center justify-between transition-all ${
                  qCount > 0
                    ? "hover:bg-primary/10 cursor-pointer"
                    : "opacity-60 cursor-not-allowed"
                }`}
              >
                <div>
                  <h4 className="text-sm font-black uppercase text-foreground">
                    {lib.name}
                  </h4>
                  <p className="text-xs font-semibold text-muted-foreground">
                    {lib.topic || "Chung"} • {qCount} câu hỏi
                  </p>
                </div>
                <Button
                  size="sm"
                  disabled={qCount === 0}
                  className="text-xs font-black uppercase border border-foreground bg-primary text-black"
                >
                  Chọn
                </Button>
              </div>
            );
          })}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="border-2 border-foreground font-bold text-xs"
          >
            Hủy
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
