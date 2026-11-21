/* eslint-disable @next/next/no-img-element */
"use client";

import * as React from "react";
import { ZoomIn } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

interface ImageLightboxProps {
  src: string;
  alt?: string;
  className?: string;
  thumbnailClassName?: string;
}

export function ImageLightbox({
  src,
  alt = "Hình ảnh minh họa",
  className = "",
  thumbnailClassName = "max-h-72 w-auto object-contain",
}: ImageLightboxProps) {
  const [isOpen, setIsOpen] = React.useState(false);

  return (
    <>
      <div
        className={`group relative inline-block cursor-zoom-in overflow-hidden rounded-lg border-2 border-foreground bg-muted/20 shadow-[2px_2px_0px_hsl(var(--shadow-color))] transition-transform hover:-translate-y-0.5 ${className}`}
        onClick={() => setIsOpen(true)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            setIsOpen(true);
          }
        }}
        title="Bấm để phóng to hình ảnh"
      >
        <img
          src={src}
          alt={alt}
          className={`${thumbnailClassName} block transition-opacity group-hover:opacity-95`}
          loading="lazy"
        />
        <div className="absolute right-2 top-2 rounded border border-foreground bg-background/90 px-1.5 py-0.5 text-[10px] font-black uppercase opacity-0 shadow transition-opacity group-hover:opacity-100 flex items-center gap-1">
          <ZoomIn className="h-3 w-3" /> Phóng to
        </div>
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-4xl p-2 sm:p-4 border-3 border-foreground bg-background shadow-[6px_6px_0px_hsl(var(--shadow-color))]">
          <DialogTitle className="sr-only">Xem ảnh chi tiết</DialogTitle>
          <div className="relative flex max-h-[85vh] items-center justify-center overflow-auto rounded bg-muted/20 p-2">
            <img
              src={src}
              alt={alt}
              className="max-h-[80vh] w-auto max-w-full object-contain rounded"
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
