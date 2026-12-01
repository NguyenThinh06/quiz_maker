"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  UploadCloud,
  FileText,
  Trash2,
  CheckCircle,
  AlertCircle,
  Clock,
  ArrowLeft,
  Sparkles,
  Eye,
  Lock,
  Globe,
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TemplateGuide } from "@/components/import/template-guide";
import { compressQuestionImage } from "@/lib/image-compress";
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
  const router = useRouter();
  const [sources, setSources] = React.useState<SourceItem[]>(initialSources);
  const [dragActive, setDragActive] = React.useState(false);
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [isUploading, setIsUploading] = React.useState(false);
  const [uploadProgress, setUploadProgress] = React.useState(0);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Multi-source selection state
  const [selectedSourceIds, setSelectedSourceIds] = React.useState<string[]>(
    [],
  );
  const [isCreateLibOpen, setIsCreateLibOpen] = React.useState(false);
  const [libName, setLibName] = React.useState("");
  const [libTopic, setLibTopic] = React.useState("");
  const [libIsPublic, setLibIsPublic] = React.useState(false);
  const [isCreatingLib, setIsCreatingLib] = React.useState(false);
  const [createLibError, setCreateLibError] = React.useState("");

  // Delete states
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = React.useState(false);
  const [deletingSingleSource, setDeletingSingleSource] = React.useState<{
    id: string;
    name: string;
  } | null>(null);
  const [isDeletingSources, setIsDeletingSources] = React.useState(false);

  const handleToggleSelect = (id: string) => {
    setSelectedSourceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSelectAll = () => {
    if (selectedSourceIds.length === sources.length) {
      setSelectedSourceIds([]);
    } else {
      setSelectedSourceIds(sources.map((s) => s.id));
    }
  };

  const handleOpenCreateLibrary = () => {
    if (selectedSourceIds.length === 0) {
      toast.error("Vui lòng chọn ít nhất 1 tài liệu để tạo thư viện.");
      return;
    }
    const firstSelected = sources.find((s) => s.id === selectedSourceIds[0]);
    setLibName(
      selectedSourceIds.length === 1 && firstSelected
        ? `Bộ câu hỏi từ ${firstSelected.fileName.replace(/\.[^/.]+$/, "")}`
        : `Thư viện tổng hợp từ ${selectedSourceIds.length} tài liệu`,
    );
    setLibTopic("Tổng hợp đề thi");
    setCreateLibError("");
    setIsCreateLibOpen(true);
  };

  const handleConfirmCreateLibrary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!libName.trim()) {
      setCreateLibError("Tên thư viện không được để trống.");
      return;
    }

    setIsCreatingLib(true);
    setCreateLibError("");

    try {
      const res = await fetch("/api/libraries/import-sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: libName.trim(),
          topic: libTopic.trim() || undefined,
          sourceIds: selectedSourceIds,
          isPublic: libIsPublic,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể tạo thư viện.");
      }

      toast.success(
        `Đã tạo thư viện thành công từ ${selectedSourceIds.length} tài liệu!`,
      );
      setIsCreateLibOpen(false);
      router.push(`/library/${data.data.id}`);
    } catch (err: unknown) {
      setCreateLibError(
        err instanceof Error
          ? err.message
          : "Đã có lỗi xảy ra khi tạo thư viện.",
      );
    } finally {
      setIsCreatingLib(false);
    }
  };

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
    const validExtensions = [
      ".xlsx",
      ".xls",
      ".json",
      ".csv",
      ".pdf",
      ".png",
      ".jpg",
      ".jpeg",
      ".webp",
    ];
    const fileName = file.name.toLowerCase();
    const hasValidExt = validExtensions.some((ext) => fileName.endsWith(ext));

    if (!hasValidExt) {
      toast.error(
        "Hỗ trợ Excel (.xlsx, .xls), JSON, CSV, PDF hoặc Ảnh (PNG, JPG, WebP). Vui lòng chọn lại.",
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

    let fileToUpload = selectedFile;
    if (
      selectedFile.type.startsWith("image/") &&
      selectedFile.size > 800 * 1024
    ) {
      fileToUpload = await compressQuestionImage(selectedFile, 1800, 0.88);
    }

    const formData = new FormData();
    formData.append("file", fileToUpload);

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
      const created = data.data as SourceItem;
      setSources((prev) => [created, ...prev]);
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      if (created.status === SourceStatus.PENDING) {
        toast.success(
          `Đã tải lên ${fileToUpload.name}! Đang mở trình bóc tách AI OCR...`,
          { closeButton: true },
        );
        router.push(`/import/${created.id}?auto=1`);
      } else {
        toast.success(`Đã tải lên thành công: ${fileToUpload.name}`, {
          closeButton: true,
        });
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Đã có lỗi xảy ra khi nhập tài liệu",
      );
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDeleteSelectedSources = async () => {
    if (selectedSourceIds.length === 0) return;
    setIsDeletingSources(true);
    try {
      const res = await fetch("/api/sources", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceIds: selectedSourceIds }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Xóa danh sách tài liệu thất bại.");
      }

      toast.success(
        `Đã xóa thành công ${data.count || selectedSourceIds.length} tài liệu.`,
      );
      setSources((prev) =>
        prev.filter((s) => !selectedSourceIds.includes(s.id)),
      );
      setSelectedSourceIds([]);
      setIsDeleteConfirmOpen(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Lỗi khi xóa tài liệu.");
    } finally {
      setIsDeletingSources(false);
    }
  };

  const handleConfirmSingleDelete = async () => {
    if (!deletingSingleSource) return;
    setIsDeletingSources(true);
    try {
      const res = await fetch(`/api/sources/${deletingSingleSource.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Xóa thất bại");
      }

      toast.success(`Đã xóa tài liệu ${deletingSingleSource.name}`);
      setSources((prev) =>
        prev.filter((s) => s.id !== deletingSingleSource.id),
      );
      setSelectedSourceIds((prev) =>
        prev.filter((id) => id !== deletingSingleSource.id),
      );
      setDeletingSingleSource(null);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Không thể xóa tài liệu",
      );
    } finally {
      setIsDeletingSources(false);
    }
  };

  const formatMimeType = (mimeType: string, fileName: string) => {
    const lower = fileName.toLowerCase();
    if (
      mimeType ===
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
      lower.endsWith(".xlsx")
    ) {
      return "Excel (.xlsx)";
    }
    if (mimeType === "application/vnd.ms-excel" || lower.endsWith(".xls")) {
      return "Excel (.xls)";
    }
    if (mimeType === "application/json") return "JSON";
    if (mimeType === "text/csv") return "CSV";
    if (mimeType === "application/pdf" || lower.endsWith(".pdf"))
      return "PDF (AI OCR)";
    if (mimeType.startsWith("image/")) return "Hình ảnh (AI OCR)";
    return mimeType;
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
          <Badge className="bg-success text-black border-2 border-foreground font-bold">
            <CheckCircle className="mr-1 h-3 w-3" /> Đã hoàn thành
          </Badge>
        );
      case SourceStatus.PROCESSING:
        return (
          <Badge className="bg-info text-black border-2 border-foreground font-bold">
            <Clock className="mr-1 h-3 w-3 animate-spin" /> Đang xử lý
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
          <Badge className="bg-primary text-black border-2 border-foreground font-bold">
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
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-black uppercase tracking-tight sm:text-4xl">
            Tải tài liệu
          </h1>
          <Badge className="bg-primary text-black border-2 border-foreground font-bold">
            Excel / CSV / JSON / PDF / Ảnh (AI OCR)
          </Badge>
        </div>
        <p className="mt-1 text-sm font-medium text-foreground/80">
          Tải lên Excel (.xlsx, .xls), CSV, JSON hoặc PDF / Ảnh chụp đề thi để
          DeepDoc + VietOCR &amp; Gemini AI tự động tạo câu hỏi.
        </p>
      </header>

      {/* Upload Drag & Drop Zone */}
      <section className="mt-8">
        <Card
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={`border-3 border-dashed border-foreground bg-card p-8 text-center shadow-[6px_6px_0px_hsl(var(--shadow-color))] transition ${
            dragActive ? "bg-accent/30 scale-[1.01]" : ""
          }`}
        >
          <UploadCloud className="mx-auto h-16 w-16 text-foreground/80" />
          <h2 className="mt-4 text-2xl font-black uppercase tracking-tight">
            Kéo thả tài liệu vào đây hoặc chọn từ máy
          </h2>
          <p className="mt-2 text-sm font-medium text-foreground/80">
            Hỗ trợ Excel (.xlsx, .xls), CSV, JSON, PDF và Ảnh (PNG, JPG, WebP)
            tối đa 10MB.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.json,.csv,.pdf,.png,.jpg,.jpeg,.webp,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,application/json,text/csv,application/pdf,image/png,image/jpeg,image/webp"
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
                className="bg-primary text-black border-2 border-foreground font-bold uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))]"
              >
                {isUploading ? "Đang tải lên..." : "Nhập tài liệu"}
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

      {/* Template Guide Section */}
      <section className="mt-8">
        <TemplateGuide />
      </section>

      {/* Uploaded Documents List */}
      <section className="mt-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-2xl font-black uppercase tracking-tight">
            Tài liệu đã tải lên ({sources.length})
          </h2>
          {sources.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSelectAll}
                className="border-2 border-foreground font-black text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                {selectedSourceIds.length === sources.length
                  ? "Bỏ chọn tất cả"
                  : "Chọn tất cả"}
              </Button>
              {selectedSourceIds.length > 0 && (
                <>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => setIsDeleteConfirmOpen(true)}
                    className="border-2 border-foreground font-black text-xs uppercase shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                  >
                    <Trash2 className="mr-1.5 h-4 w-4" />
                    Xóa {selectedSourceIds.length} tài liệu đã chọn
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleOpenCreateLibrary}
                    className="bg-primary text-black border-2 border-foreground font-black text-xs uppercase shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
                  >
                    <Sparkles className="mr-1.5 h-4 w-4" />
                    Tạo thư viện từ {selectedSourceIds.length} tài liệu đã chọn
                  </Button>
                </>
              )}
            </div>
          )}
        </div>

        {sources.length === 0 ? (
          <Card className="mt-6 border-2 border-dashed border-foreground bg-card p-8 text-center">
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
                className={`flex flex-col border-3 transition-all ${
                  selectedSourceIds.includes(s.id)
                    ? "border-foreground bg-primary/20 shadow-[5px_5px_0px_hsl(var(--shadow-color))]"
                    : "border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))]"
                }`}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedSourceIds.includes(s.id)}
                        onChange={() => handleToggleSelect(s.id)}
                        className="h-4 w-4 rounded border-2 border-foreground accent-primary cursor-pointer"
                        title="Chọn tài liệu này để tạo thư viện"
                      />
                      {getStatusBadge(s.status)}
                    </div>
                    <span className="text-xs font-bold text-foreground/60">
                      {new Date(s.createdAt).toLocaleDateString("vi-VN")}
                    </span>
                  </div>
                  <CardTitle className="mt-2 text-lg font-bold line-clamp-1">
                    {s.fileName}
                  </CardTitle>
                  <CardDescription className="text-xs font-medium text-foreground/70">
                    Kích thước: {formatFileSize(s.fileSize)} • Định dạng:{" "}
                    {formatMimeType(s.mimeType, s.fileName)}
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
                    <Link href={`/import/${s.id}`}>
                      <Eye className="mr-1.5 h-4 w-4" />
                      Xem trước
                    </Link>
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() =>
                      setDeletingSingleSource({ id: s.id, name: s.fileName })
                    }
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

      {/* Create Library from Selected Sources Dialog */}
      <Dialog open={isCreateLibOpen} onOpenChange={setIsCreateLibOpen}>
        <DialogContent className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] sm:max-w-md p-4 sm:p-6">
          <form
            onSubmit={handleConfirmCreateLibrary}
            className="min-w-0 w-full"
          >
            <DialogHeader className="pr-8 text-left">
              <DialogTitle className="text-2xl font-black uppercase flex items-center gap-2">
                <Sparkles className="h-6 w-6 shrink-0 text-primary" />
                <span>Tạo thư viện từ {selectedSourceIds.length} tài liệu</span>
              </DialogTitle>
              <DialogDescription className="font-medium text-foreground/80">
                Toàn bộ câu hỏi từ các tài liệu đã chọn sẽ được gộp tự động vào
                thư viện mới.
              </DialogDescription>
            </DialogHeader>

            {createLibError && (
              <div className="mt-4 rounded border-2 border-destructive bg-destructive/10 p-3 text-sm font-bold text-destructive">
                {createLibError}
              </div>
            )}

            <div className="mt-4 space-y-4">
              <div>
                <Label
                  htmlFor="libName"
                  className="font-bold text-xs uppercase"
                >
                  Tên thư viện *
                </Label>
                <Input
                  id="libName"
                  value={libName}
                  onChange={(e) => setLibName(e.target.value)}
                  placeholder="Ví dụ: Đề thi tổng hợp kỳ 1"
                  className="mt-1 border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                  required
                />
              </div>

              <div>
                <Label
                  htmlFor="libTopic"
                  className="font-bold text-xs uppercase"
                >
                  Chủ đề / Môn học
                </Label>
                <Input
                  id="libTopic"
                  value={libTopic}
                  onChange={(e) => setLibTopic(e.target.value)}
                  placeholder="Ví dụ: Toán học, Vật lý..."
                  className="mt-1 border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                />
              </div>

              {/* Visibility Mode */}
              <div className="space-y-1.5">
                <Label className="font-bold text-xs uppercase">
                  Chế độ hiển thị
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setLibIsPublic(false)}
                    className={`p-2 rounded border-2 border-foreground text-left transition-all cursor-pointer ${
                      !libIsPublic
                        ? "bg-primary text-black font-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                        : "bg-muted text-foreground/80 font-bold hover:bg-card"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs">
                      <Lock className="h-3.5 w-3.5" />
                      <span>Riêng tư</span>
                    </div>
                    <p className="text-[10px] text-foreground/70 font-medium mt-0.5">
                      Chỉ mình bạn xem & làm bài
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setLibIsPublic(true)}
                    className={`p-2 rounded border-2 border-foreground text-left transition-all cursor-pointer ${
                      libIsPublic
                        ? "bg-emerald-300 text-black font-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                        : "bg-muted text-foreground/80 font-bold hover:bg-card"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs">
                      <Globe className="h-3.5 w-3.5 text-emerald-800" />
                      <span>Công khai</span>
                    </div>
                    <p className="text-[10px] text-foreground/70 font-medium mt-0.5">
                      Ai có link/kho đề đều làm được
                    </p>
                  </button>
                </div>
              </div>
            </div>

            <DialogFooter className="mt-6 flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateLibOpen(false)}
                className="border-2 border-foreground font-bold"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={isCreatingLib}
                className="bg-primary text-black border-2 border-foreground font-black uppercase shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                {isCreatingLib ? "Đang tạo..." : "Tạo và gộp câu hỏi"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Bulk Delete Confirm Dialog */}
      <Dialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
        <DialogContent className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase flex items-center gap-2 text-destructive">
              <Trash2 className="h-5 w-5" />
              Xác nhận xóa tài liệu đã chọn
            </DialogTitle>
            <DialogDescription className="font-medium text-foreground/80">
              Bạn có chắc chắn muốn xóa {selectedSourceIds.length} tài liệu đã
              chọn không? Nội dung tài liệu đã nhập sẽ bị xóa vĩnh viễn. Các câu
              hỏi đã tạo vẫn được giữ lại.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isDeletingSources}
              onClick={() => setIsDeleteConfirmOpen(false)}
              className="border-2 border-foreground font-bold"
            >
              Hủy
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isDeletingSources}
              onClick={handleDeleteSelectedSources}
              className="border-2 border-foreground font-black uppercase shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            >
              {isDeletingSources ? "Đang xóa..." : "Xóa vĩnh viễn"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Single Delete Confirm Dialog */}
      <Dialog
        open={!!deletingSingleSource}
        onOpenChange={(open) => !open && setDeletingSingleSource(null)}
      >
        <DialogContent className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase flex items-center gap-2 text-destructive">
              <Trash2 className="h-5 w-5" />
              Xóa tài liệu
            </DialogTitle>
            <DialogDescription className="font-medium text-foreground/80">
              Bạn có chắc chắn muốn xóa tài liệu &quot;
              {deletingSingleSource?.name}&quot; không? Hành động này không thể
              hoàn tác.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isDeletingSources}
              onClick={() => setDeletingSingleSource(null)}
              className="border-2 border-foreground font-bold"
            >
              Hủy
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isDeletingSources}
              onClick={handleConfirmSingleDelete}
              className="border-2 border-foreground font-black uppercase shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            >
              {isDeletingSources ? "Đang xóa..." : "Xác nhận xóa"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
