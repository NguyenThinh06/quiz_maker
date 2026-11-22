/* eslint-disable @next/next/no-img-element */
"use client";

import * as React from "react";
import { ImageIcon, Trash2, Loader2, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { compressQuestionImage } from "@/lib/image-compress";
import { toast } from "sonner";

interface QuestionImageUploaderProps {
  imageUrl: string | null;
  onImageChange: (url: string | null) => void;
  disabled?: boolean;
}

export function QuestionImageUploader({
  imageUrl,
  onImageChange,
  disabled = false,
}: QuestionImageUploaderProps) {
  const [isUploading, setIsUploading] = React.useState(false);
  const [isDragging, setIsDragging] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleUpload = React.useCallback(
    async (file: File) => {
      if (!file || !file.type.startsWith("image/")) {
        toast.error("Vui lòng chọn tệp hình ảnh hợp lệ (PNG, JPG, WEBP, GIF).");
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        toast.error("Kích thước tệp vượt quá 5MB.");
        return;
      }

      setIsUploading(true);
      try {
        // 1. Client-side compression to WebP (max-width 900px)
        const compressedFile = await compressQuestionImage(file);

        // 2. Upload to Cloudflare R2 via our secure API endpoint
        const formData = new FormData();
        formData.append("file", compressedFile);

        const res = await fetch("/api/upload/image", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) {
          const errorData = await res.json().catch(() => ({}));
          throw new Error(errorData.error || "Không thể tải ảnh lên.");
        }

        const { data } = await res.json();
        onImageChange(data.url);
        toast.success("Tải ảnh câu hỏi thành công!");
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Đã xảy ra lỗi khi tải ảnh.";
        toast.error(message);
      } finally {
        setIsUploading(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }
    },
    [onImageChange],
  );

  // Global paste listener: Pressing Ctrl+V / Cmd+V with an image in clipboard pastes it
  React.useEffect(() => {
    if (disabled) return;

    const handleWindowPaste = (e: ClipboardEvent) => {
      if (disabled || isUploading) return;

      const clipboardData = e.clipboardData;
      if (!clipboardData) return;

      // Check for image in clipboard items (e.g. Snipping tool, copy image from web)
      const items = Array.from(clipboardData.items || []);
      const imageItem = items.find((item) => item.type.startsWith("image/"));
      if (imageItem) {
        const file = imageItem.getAsFile();
        if (file) {
          e.preventDefault();
          e.stopPropagation();
          void handleUpload(file);
          return;
        }
      }

      // Fallback check in clipboard files
      const files = Array.from(clipboardData.files || []);
      const imageFile = files.find((f) => f.type.startsWith("image/"));
      if (imageFile) {
        e.preventDefault();
        e.stopPropagation();
        void handleUpload(imageFile);
      }
    };

    window.addEventListener("paste", handleWindowPaste);
    return () => {
      window.removeEventListener("paste", handleWindowPaste);
    };
  }, [disabled, isUploading, handleUpload]);

  const handleContainerPaste = (e: React.ClipboardEvent) => {
    if (disabled || isUploading) return;
    const items = Array.from(e.clipboardData.items || []);
    const imageItem = items.find((item) => item.type.startsWith("image/"));
    if (imageItem) {
      const file = imageItem.getAsFile();
      if (file) {
        e.preventDefault();
        e.stopPropagation();
        void handleUpload(file);
        return;
      }
    }

    const files = Array.from(e.clipboardData.files || []);
    const imageFile = files.find((f) => f.type.startsWith("image/"));
    if (imageFile) {
      e.preventDefault();
      e.stopPropagation();
      void handleUpload(imageFile);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleUpload(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled && !isUploading) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled || isUploading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleUpload(file);
    }
  };

  const handleRemove = async () => {
    const currentUrl = imageUrl;
    onImageChange(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    if (currentUrl) {
      try {
        await fetch("/api/upload/image", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: currentUrl }),
        });
      } catch (err) {
        console.warn("Lỗi khi xóa ảnh:", err);
      }
    }
  };

  return (
    <div className="space-y-2" onPaste={handleContainerPaste}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled || isUploading}
      />

      {imageUrl ? (
        <div className="relative rounded-lg border-2 border-foreground bg-card p-2 shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
          {isUploading && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-lg bg-background/80 backdrop-blur-xs">
              <Loader2 className="h-6 w-6 animate-spin text-primary mb-1" />
              <span className="text-xs font-bold text-foreground">
                Đang thay thế ảnh...
              </span>
            </div>
          )}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative h-28 w-36 shrink-0 overflow-hidden rounded border border-foreground/30 bg-muted/20">
              <img
                src={imageUrl}
                alt="Minh họa câu hỏi"
                className="h-full w-full object-contain"
                loading="lazy"
              />
            </div>
            <div className="flex flex-1 flex-col justify-between self-stretch py-1">
              <div className="text-xs font-semibold text-muted-foreground truncate max-w-xs">
                {imageUrl}
              </div>
              <div className="flex items-center gap-2 mt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={disabled || isUploading}
                  className="border-2 border-foreground text-xs font-black uppercase shadow-[1px_1px_0px_hsl(var(--shadow-color))]"
                >
                  <UploadCloud className="mr-1.5 h-3.5 w-3.5" /> Thay ảnh khác
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleRemove}
                  disabled={disabled || isUploading}
                  className="border-2 border-destructive text-destructive hover:bg-destructive hover:text-white text-xs font-black uppercase shadow-[1px_1px_0px_hsl(var(--shadow-color))]"
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Gỡ ảnh
                </Button>
              </div>
              <p className="text-[10px] text-muted-foreground mt-1.5 font-medium flex items-center gap-1">
                <span>💡 Có thể nhấn</span>
                <kbd className="inline-flex items-center px-1 py-0.2 rounded border border-foreground/30 bg-muted text-[10px] font-mono font-bold text-foreground">
                  Ctrl + V
                </kbd>
                <span>để dán ảnh mới thay thế trực tiếp.</span>
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div
          tabIndex={0}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`flex flex-col sm:flex-row items-center justify-between gap-3 rounded-lg border-2 border-dashed p-3 transition-colors focus:outline-hidden focus:ring-2 focus:ring-primary ${
            isDragging
              ? "border-primary bg-primary/10"
              : "border-foreground/30 bg-muted/10 hover:border-foreground/60"
          }`}
        >
          <div className="flex items-center gap-2.5 text-xs font-bold text-muted-foreground">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded border-2 border-foreground bg-primary/20 text-foreground">
              {isUploading ? (
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
              ) : (
                <ImageIcon className="h-4 w-4" />
              )}
            </div>
            <div>
              <p className="font-black text-foreground uppercase tracking-tight">
                {isUploading
                  ? "Đang nén & tải ảnh lên..."
                  : "Hình ảnh minh họa"}
              </p>
              <div className="flex flex-wrap items-center gap-1 text-[11px] font-medium text-muted-foreground">
                <span>Kéo thả, chọn tệp hoặc nhấn</span>
                <kbd className="inline-flex items-center px-1.5 py-0.5 rounded border border-foreground/30 bg-muted text-[10px] font-mono font-bold text-foreground">
                  Ctrl + V
                </kbd>
                <span>để dán ảnh từ clipboard</span>
              </div>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled || isUploading}
            className="border-2 border-foreground text-xs font-black uppercase shadow-[2px_2px_0px_hsl(var(--shadow-color))] shrink-0"
          >
            {isUploading ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                Đang tải...
              </>
            ) : (
              <>
                <ImageIcon className="mr-1.5 h-3.5 w-3.5" />
                Chọn ảnh
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
