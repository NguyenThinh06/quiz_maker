"use client";

import * as React from "react";
import Link from "next/link";
import {
  UploadCloud,
  FileText,
  Trash2,
  CheckCircle,
  AlertCircle,
  Clock,
  ArrowLeft,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { SourceStatus } from "@prisma/client";

export interface SourceItem {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  status: SourceStatus;
  errorMessage?: string | null;
  createdAt: Date | string;
  library?: {
    id: string;
    name: string;
  } | null;
}

interface ImportClientProps {
  initialSources: SourceItem[];
}

export function ImportClient({ initialSources }: ImportClientProps) {
  const [sources, setSources] = React.useState<SourceItem[]>(initialSources);
  const [dragActive, setDragActive] = React.useState(false);
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [isUploading, setIsUploading] = React.useState(false);
  const [uploadProgress, setUploadProgress] = React.useState(0);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (file: File) => {
    const validTypes = [
      "application/pdf",
      "image/png",
      "image/jpeg",
      "image/jpg",
      "image/webp",
      "application/json",
    ];

    const isJsonFile =
      file.type === "application/json" ||
      file.name.toLowerCase().endsWith(".json");

    if (!validTypes.includes(file.type) && !isJsonFile) {
      toast.error(
        "Chỉ hỗ trợ file PDF, JSON hoặc hình ảnh (PNG, JPEG, WebP). Vui lòng chọn lại.",
      );
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Kích thước file không được vượt quá 10MB.");
      return;
    }

    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setUploadProgress(20);

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      setUploadProgress(60);
      const res = await fetch("/api/sources", {
        method: "POST",
        body: formData,
      });

      setUploadProgress(90);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Tải lên thất bại");
      }

      setUploadProgress(100);
      toast.success(`Đã tải lên thành công: ${selectedFile.name}`);
      setSources((prev) => [data.data, ...prev]);
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Đã có lỗi xảy ra khi tải file lên kho lưu trữ",
      );
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    try {
      const res = await fetch(`/api/sources/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Xóa thất bại");
      }

      toast.success(`Đã xóa tài liệu ${name}`);
      setSources((prev) => prev.filter((s) => s.id !== id));
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Không thể xóa tài liệu",
      );
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const getStatusBadge = (status: SourceStatus) => {
    switch (status) {
      case SourceStatus.COMPLETED:
        return (
          <Badge className="bg-success text-foreground border-2 border-foreground font-bold">
            <CheckCircle className="mr-1 h-3 w-3" /> Đã hoàn thành
          </Badge>
        );
      case SourceStatus.PROCESSING:
        return (
          <Badge className="bg-info text-foreground border-2 border-foreground font-bold">
            <Clock className="mr-1 h-3 w-3 animate-spin" /> Đang OCR
          </Badge>
        );
      case SourceStatus.FAILED:
        return (
          <Badge className="bg-destructive text-white border-2 border-foreground font-bold">
            <AlertCircle className="mr-1 h-3 w-3" /> Thất bại
          </Badge>
        );
      case SourceStatus.PENDING:
      default:
        return (
          <Badge className="bg-primary text-foreground border-2 border-foreground font-bold">
            <Clock className="mr-1 h-3 w-3" /> Chờ xử lý
          </Badge>
        );
    }
  };

  return (
    <div className="mx-auto min-h-screen max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top back navigation */}
      <div className="mb-6">
        <Button
          asChild
          variant="outline"
          size="sm"
          className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
        >
          <Link href="/dashboard">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Quay lại Dashboard
          </Link>
        </Button>
      </div>

      {/* Header */}
      <header className="border-b-3 border-foreground pb-6">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-black uppercase tracking-tight sm:text-4xl">
            Tải tài liệu
          </h1>
          <Badge className="bg-primary text-foreground border-2 border-foreground font-bold">
            S3 Storage
          </Badge>
        </div>
        <p className="mt-1 text-sm font-medium text-foreground/80">
          Tải lên đề thi, giáo trình, ảnh chụp tài liệu (PDF, PNG, JPEG) hoặc
          file JSON câu hỏi để tạo bài kiểm tra.
        </p>
      </header>

      {/* Upload Drag & Drop Zone */}
      <section className="mt-8">
        <Card
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={`border-3 border-dashed border-foreground bg-white p-8 text-center shadow-[6px_6px_0px_hsl(var(--shadow-color))] transition ${
            dragActive ? "bg-accent/30 scale-[1.01]" : ""
          }`}
        >
          <UploadCloud className="mx-auto h-16 w-16 text-foreground/80" />
          <h2 className="mt-4 text-2xl font-black uppercase tracking-tight">
            Kéo thả tài liệu vào đây hoặc chọn từ máy
          </h2>
          <p className="mt-2 text-sm font-medium text-foreground/80">
            Hỗ trợ file PDF, JSON hoặc ảnh (PNG, JPEG, WebP) dung lượng tối đa
            10MB.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.json,application/json,image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            className="hidden"
            id="file-upload"
          />

          <div className="mt-6 flex flex-wrap justify-center gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            >
              Chọn tệp tin...
            </Button>
            {selectedFile && (
              <Button
                type="button"
                onClick={handleUpload}
                disabled={isUploading}
                className="bg-primary text-foreground border-2 border-foreground font-bold uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))]"
              >
                {isUploading ? "Đang tải lên..." : "Tải lên kho lưu trữ"}
              </Button>
            )}
          </div>

          {selectedFile && (
            <div className="mt-6 mx-auto max-w-md rounded border-2 border-foreground bg-primary/20 p-4 text-left">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 overflow-hidden">
                  <FileText className="h-5 w-5 shrink-0" />
                  <span className="truncate font-bold text-sm">
                    {selectedFile.name}
                  </span>
                </div>
                <span className="text-xs font-bold shrink-0 ml-2">
                  {formatFileSize(selectedFile.size)}
                </span>
              </div>
              {isUploading && (
                <div className="mt-3">
                  <Progress
                    value={uploadProgress}
                    className="h-3 border border-foreground"
                  />
                </div>
              )}
            </div>
          )}
        </Card>
      </section>

      {/* Uploaded Documents List */}
      <section className="mt-12">
        <h2 className="text-2xl font-black uppercase tracking-tight">
          Tài liệu đã tải lên ({sources.length})
        </h2>

        {sources.length === 0 ? (
          <Card className="mt-6 border-2 border-dashed border-foreground bg-white p-8 text-center">
            <p className="font-medium text-foreground/70">
              Chưa có tài liệu nào được tải lên. Hãy chọn file phía trên để bắt
              đầu.
            </p>
          </Card>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sources.map((s) => (
              <Card
                key={s.id}
                className="flex flex-col border-3 border-foreground bg-white shadow-[4px_4px_0px_hsl(var(--shadow-color))]"
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    {getStatusBadge(s.status)}
                    <span className="text-xs font-bold text-foreground/60">
                      {new Date(s.createdAt).toLocaleDateString("vi-VN")}
                    </span>
                  </div>
                  <CardTitle className="mt-2 text-lg font-bold line-clamp-1">
                    {s.fileName}
                  </CardTitle>
                  <CardDescription className="text-xs font-medium text-foreground/70">
                    Kích thước: {formatFileSize(s.fileSize)} • Định dạng:{" "}
                    {s.mimeType}
                  </CardDescription>
                </CardHeader>

                <CardContent className="mt-auto pt-2 pb-2">
                  {s.library && (
                    <Badge
                      variant="outline"
                      className="border border-foreground text-xs font-bold"
                    >
                      Gắn với: {s.library.name}
                    </Badge>
                  )}
                </CardContent>

                <CardFooter className="flex items-center justify-between border-t-2 border-foreground pt-3 pb-3">
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="border-2 border-foreground font-bold hover:bg-accent"
                  >
                    <Link href={`/ocr/preview/${s.id}`}>
                      <Sparkles className="mr-1.5 h-4 w-4" />
                      Xem trước OCR
                    </Link>
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleDelete(s.id, s.fileName)}
                    className="h-8 w-8 border-2 border-foreground hover:bg-destructive hover:text-white"
                    title="Xóa tài liệu"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
