"use client";

import * as React from "react";
import { Check, Copy, Globe, KeyRound, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface LibraryShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  libraryName: string;
  isPublic: boolean;
  shareCode: string | null;
  isUpdatingShare: boolean;
  copiedCode: boolean;
  onUpdateSharing: (mode: "PUBLIC" | "CODE" | "PRIVATE") => void;
  onCopyShareCode: (code: string) => void;
}

export function LibraryShareDialog({
  open,
  onOpenChange,
  libraryName,
  isPublic,
  shareCode,
  isUpdatingShare,
  copiedCode,
  onUpdateSharing,
  onCopyShareCode,
}: LibraryShareDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-3 border-foreground bg-card p-6 shadow-[6px_6px_0px_hsl(var(--shadow-color))] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl font-black uppercase flex items-center gap-2">
            <Globe className="h-5 w-5 text-primary" /> Cài đặt chia sẻ kho đề
          </DialogTitle>
          <DialogDescription className="text-xs font-semibold text-muted-foreground">
            Tùy chọn cách thức chia sẻ bộ câu hỏi &ldquo;{libraryName}&rdquo;
            cho người khác
          </DialogDescription>
        </DialogHeader>

        <div className="my-2 p-3 rounded-lg border-2 border-foreground bg-muted/50 flex items-center justify-between">
          <span className="text-xs font-black uppercase text-muted-foreground">
            Trạng thái hiện tại:
          </span>
          {isPublic ? (
            <Badge className="bg-emerald-300 text-black border border-foreground font-black text-xs uppercase">
              🌐 Công khai toàn bộ
            </Badge>
          ) : shareCode ? (
            <Badge className="bg-sky-300 text-black border border-foreground font-black text-xs uppercase">
              🔑 Chia sẻ bằng mã
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="border border-foreground font-bold text-xs uppercase text-muted-foreground"
            >
              🔒 Riêng tư
            </Badge>
          )}
        </div>

        <div className="space-y-4 py-2">
          <div
            className={`p-4 rounded-xl border-3 border-foreground transition-all ${
              isPublic
                ? "bg-emerald-500/10 border-emerald-600"
                : "bg-card hover:bg-muted/30"
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-lg border-2 border-foreground bg-emerald-300 flex items-center justify-center shrink-0">
                <Globe className="h-5 w-5 text-black" />
              </div>
              <div className="flex-1 space-y-1">
                <h4 className="font-black uppercase text-sm">
                  Công khai cho toàn bộ
                </h4>
                <p className="text-xs text-muted-foreground font-semibold leading-relaxed">
                  Kho đề sẽ xuất hiện trực tiếp trên trang{" "}
                  <strong>Khám phá (/explore)</strong>. Bất kỳ ai vào web đều có
                  thể tìm kiếm, xem câu hỏi và tải về thư viện của họ.
                </p>
                <div className="pt-2">
                  <Button
                    type="button"
                    disabled={isUpdatingShare || isPublic}
                    onClick={() => onUpdateSharing("PUBLIC")}
                    className={`text-xs font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] ${
                      isPublic
                        ? "bg-emerald-300 text-black cursor-default"
                        : "bg-primary text-black hover:bg-primary/90"
                    }`}
                  >
                    {isPublic
                      ? "✓ Đang công khai toàn bộ"
                      : "Bật công khai toàn bộ"}
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <div
            className={`p-4 rounded-xl border-3 border-foreground transition-all ${
              !isPublic && shareCode
                ? "bg-sky-500/10 border-sky-600"
                : "bg-card hover:bg-muted/30"
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-lg border-2 border-foreground bg-sky-300 flex items-center justify-center shrink-0">
                <KeyRound className="h-5 w-5 text-black" />
              </div>
              <div className="flex-1 space-y-1">
                <h4 className="font-black uppercase text-sm">
                  Tạo mã để người khác lấy
                </h4>
                <p className="text-xs text-muted-foreground font-semibold leading-relaxed">
                  Kho đề <strong>KHÔNG</strong> xuất hiện trên trang Khám phá.
                  Chỉ những ai có mã chia sẻ bí mật mới có thể nhập mã và lấy đề
                  về tài khoản.
                </p>

                {!isPublic && shareCode ? (
                  <div className="pt-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 font-mono text-base font-black px-3 py-2 bg-background border-2 border-foreground rounded text-center tracking-widest text-primary">
                        {shareCode}
                      </div>
                      <Button
                        type="button"
                        onClick={() => onCopyShareCode(shareCode)}
                        className="bg-primary text-black font-black uppercase border-2 border-foreground text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                      >
                        {copiedCode ? (
                          <>
                            <Check className="mr-1 h-3.5 w-3.5" /> Đã chép
                          </>
                        ) : (
                          <>
                            <Copy className="mr-1 h-3.5 w-3.5" /> Chép mã
                          </>
                        )}
                      </Button>
                    </div>
                    <p className="text-[11px] font-bold text-muted-foreground">
                      💡 Hướng dẫn: Người nhận chỉ cần vào{" "}
                      <strong>Khám phá &gt; Nhập mã kho đề</strong> và điền mã
                      trên.
                    </p>
                  </div>
                ) : (
                  <div className="pt-2">
                    <Button
                      type="button"
                      disabled={isUpdatingShare}
                      onClick={() => onUpdateSharing("CODE")}
                      className="bg-sky-300 text-black hover:bg-sky-400 text-xs font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                    >
                      <KeyRound className="mr-1.5 h-3.5 w-3.5" /> Tạo mã chia sẻ
                      ngay
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {(isPublic || shareCode) && (
            <div className="pt-2 border-t-2 border-foreground/10 flex justify-end">
              <Button
                type="button"
                variant="outline"
                disabled={isUpdatingShare}
                onClick={() => onUpdateSharing("PRIVATE")}
                className="text-xs font-bold uppercase border-2 border-destructive text-destructive hover:bg-destructive/10"
              >
                <Lock className="mr-1.5 h-3.5 w-3.5" /> Chuyển về riêng tư (Tắt
                chia sẻ &amp; hủy mã)
              </Button>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="border-2 border-foreground font-black uppercase text-xs"
          >
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
