"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  BookOpen,
  Trash2,
  Edit3,
  ArrowUpDown,
  UploadCloud,
  Sparkles,
  Settings,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

export interface LibraryItem {
  id: string;
  name: string;
  topic: string | null;
  description: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  _count?: {
    questions: number;
  };
}

export interface SourceOption {
  id: string;
  fileName: string;
  mimeType: string;
  status: string;
  createdAt: Date | string;
}

interface DashboardClientProps {
  initialLibraries: LibraryItem[];
  availableSources?: SourceOption[];
  userEmail?: string | null;
}

export function DashboardClient({
  initialLibraries,
  availableSources = [],
  userEmail,
}: DashboardClientProps) {
  const router = useRouter();
  const [libraries, setLibraries] =
    React.useState<LibraryItem[]>(initialLibraries);
  const [search, setSearch] = React.useState("");
  const [sortOrder, setSortOrder] = React.useState<"asc" | "desc">("desc");

  // Create Modal
  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [topic, setTopic] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [selectedSourceIds, setSelectedSourceIds] = React.useState<string[]>(
    [],
  );
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState("");

  // Edit Modal
  const [editingLib, setEditingLib] = React.useState<LibraryItem | null>(null);
  const [editName, setEditName] = React.useState("");
  const [editTopic, setEditTopic] = React.useState("");
  const [editDescription, setEditDescription] = React.useState("");

  // Delete Modal
  const [deletingLib, setDeletingLib] = React.useState<LibraryItem | null>(
    null,
  );

  const filteredLibraries = React.useMemo(() => {
    return libraries
      .filter((lib) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          lib.name.toLowerCase().includes(q) ||
          (lib.topic && lib.topic.toLowerCase().includes(q)) ||
          (lib.description && lib.description.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        const dateA = new Date(a.updatedAt).getTime();
        const dateB = new Date(b.updatedAt).getTime();
        return sortOrder === "desc" ? dateB - dateA : dateA - dateB;
      });
  }, [libraries, search, sortOrder]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMessage("Tên thư viện không được để trống");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    if (selectedSourceIds.length > 0) {
      try {
        const res = await fetch("/api/libraries/import-sources", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            topic: topic.trim() || undefined,
            sourceIds: selectedSourceIds,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Không thể tạo thư viện từ tài liệu");
        }

        setLibraries((prev) => [data.data, ...prev]);
        setName("");
        setTopic("");
        setDescription("");
        setSelectedSourceIds([]);
        setIsCreateOpen(false);
        router.push(`/library/${data.data.id}`);
        return;
      } catch (err: unknown) {
        setErrorMessage(
          err instanceof Error ? err.message : "Đã có lỗi xảy ra",
        );
        setIsSubmitting(false);
        return;
      }
    }

    try {
      const res = await fetch("/api/libraries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, topic, description }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Không thể tạo thư viện");
      }

      const { data } = await res.json();
      setLibraries((prev) => [data, ...prev]);
      setName("");
      setTopic("");
      setDescription("");
      setSelectedSourceIds([]);
      setIsCreateOpen(false);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Đã có lỗi xảy ra");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLib || !editName.trim()) return;

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const res = await fetch(`/api/libraries/${editingLib.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          topic: editTopic,
          description: editDescription,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Không thể cập nhật thư viện");
      }

      const { data } = await res.json();
      setLibraries((prev) =>
        prev.map((lib) => (lib.id === editingLib.id ? data : lib)),
      );
      setEditingLib(null);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Đã có lỗi xảy ra");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingLib) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/libraries/${deletingLib.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Không thể xóa thư viện");
      }

      setLibraries((prev) => prev.filter((lib) => lib.id !== deletingLib.id));
      setDeletingLib(null);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Không thể xóa thư viện");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto min-h-screen max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="flex flex-col gap-4 border-b-3 border-foreground pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-black uppercase tracking-tight sm:text-4xl">
              Thư viện câu hỏi
            </h1>
            <Badge variant="secondary" className="border-2 border-foreground">
              {libraries.length} thư viện
            </Badge>
          </div>
          <p className="mt-1 text-sm font-medium text-foreground/80">
            Quản lý các bộ đề và câu hỏi kiểm tra của bạn (
            {userEmail || "Giáo viên"}).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            asChild
            variant="outline"
            className="border-2 border-foreground font-bold shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-accent"
          >
            <Link href="/settings">
              <Settings className="mr-2 h-5 w-5" />
              Cài đặt tài khoản
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="border-2 border-foreground font-bold shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-accent"
          >
            <Link href="/import">
              <UploadCloud className="mr-2 h-5 w-5" />
              Tải tài liệu
            </Link>
          </Button>
          <Button
            onClick={() => {
              setErrorMessage("");
              setIsCreateOpen(true);
            }}
            className="bg-primary text-foreground font-bold uppercase shadow-[4px_4px_0px_hsl(var(--shadow-color))]"
          >
            <Plus className="mr-2 h-5 w-5" />
            Tạo thư viện mới
          </Button>
        </div>
      </header>

      {/* Filter & Search Bar */}
      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-foreground/60" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên hoặc chủ đề..."
            className="border-2 border-foreground bg-white pl-9 font-medium shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() =>
              setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"))
            }
            className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
          >
            <ArrowUpDown className="mr-2 h-4 w-4" />
            {sortOrder === "desc" ? "Mới nhất trước" : "Cũ nhất trước"}
          </Button>
        </div>
      </div>

      {/* Library Grid */}
      {filteredLibraries.length === 0 ? (
        <Card className="mt-12 border-3 border-dashed border-foreground bg-white p-12 text-center shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
          <BookOpen className="mx-auto h-12 w-12 text-foreground/60" />
          <h3 className="mt-4 text-xl font-bold uppercase">
            Chưa có thư viện nào
          </h3>
          <p className="mt-2 text-foreground/80">
            {search
              ? "Không tìm thấy thư viện khớp với từ khóa."
              : "Hãy tạo thư viện đầu tiên của bạn để bắt đầu soạn câu hỏi."}
          </p>
          {!search && (
            <Button
              onClick={() => setIsCreateOpen(true)}
              className="mt-6 bg-primary text-foreground font-bold uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))]"
            >
              <Plus className="mr-2 h-4 w-4" />
              Tạo thư viện ngay
            </Button>
          )}
        </Card>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredLibraries.map((lib) => (
            <Card
              key={lib.id}
              className="flex flex-col border-3 border-foreground bg-white shadow-[4px_4px_0px_hsl(var(--shadow-color))] transition hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[6px_6px_0px_hsl(var(--shadow-color))]"
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <Badge className="bg-accent text-foreground border-2 border-foreground font-bold">
                    {lib.topic || "Chung"}
                  </Badge>
                  <span className="text-xs font-bold text-foreground/70">
                    {new Date(lib.updatedAt).toLocaleDateString("vi-VN")}
                  </span>
                </div>
                <CardTitle className="mt-3 text-xl font-black uppercase line-clamp-1">
                  {lib.name}
                </CardTitle>
                <CardDescription className="text-sm font-medium text-foreground/80 line-clamp-2">
                  {lib.description ||
                    "Chưa có mô tả chi tiết cho thư viện này."}
                </CardDescription>
              </CardHeader>

              <CardContent className="mt-auto pt-0 pb-3">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <span className="rounded bg-info/40 px-2 py-0.5 border border-foreground">
                    {lib._count?.questions ?? 0} câu hỏi
                  </span>
                </div>
              </CardContent>

              <CardFooter className="flex items-center justify-between border-t-2 border-foreground pt-3 pb-3">
                <Button
                  asChild
                  variant="default"
                  size="sm"
                  className="bg-primary text-foreground font-bold border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                >
                  <Link href={`/library/${lib.id}`}>Vào thư viện</Link>
                </Button>
                <div className="flex gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => {
                      setEditingLib(lib);
                      setEditName(lib.name);
                      setEditTopic(lib.topic || "");
                      setEditDescription(lib.description || "");
                      setErrorMessage("");
                    }}
                    className="h-8 w-8 border-2 border-foreground hover:bg-accent"
                    title="Sửa thông tin"
                  >
                    <Edit3 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setDeletingLib(lib)}
                    className="h-8 w-8 border-2 border-foreground hover:bg-destructive hover:text-white"
                    title="Xóa thư viện"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Uploaded Sources on Dashboard */}
      {availableSources.length > 0 && (
        <section className="mt-12 border-t-3 border-foreground pt-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-black uppercase tracking-tight flex items-center gap-2">
                <Sparkles className="h-6 w-6 text-primary" />
                Tài liệu đã tải lên &amp; Quét chữ ({availableSources.length})
              </h2>
              <p className="text-xs sm:text-sm font-medium text-foreground/80 mt-1">
                Tài liệu đã xử lý OCR hoặc tải lên thành công. Bạn có thể chọn
                để tạo thư viện bài thi.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                asChild
                variant="outline"
                size="sm"
                className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                <Link href="/import">
                  <UploadCloud className="mr-1.5 h-4 w-4" /> Tải thêm tài liệu
                </Link>
              </Button>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {availableSources.map((s) => (
              <Card
                key={s.id}
                className="flex flex-col border-3 border-foreground bg-white shadow-[4px_4px_0px_hsl(var(--shadow-color))]"
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge className="bg-success text-foreground border-2 border-foreground font-bold text-xs">
                      {s.mimeType === "application/json"
                        ? "Tệp JSON"
                        : s.mimeType === "text/csv"
                          ? "Tệp CSV"
                          : "Đã OCR"}
                    </Badge>
                    <span className="text-xs font-bold text-foreground/60">
                      {new Date(s.createdAt).toLocaleDateString("vi-VN")}
                    </span>
                  </div>
                  <CardTitle className="mt-2 text-base font-bold line-clamp-1">
                    {s.fileName}
                  </CardTitle>
                </CardHeader>
                <CardFooter className="mt-auto flex items-center justify-between border-t-2 border-foreground pt-3 pb-3">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setSelectedSourceIds([s.id]);
                      setName(
                        `Bộ câu hỏi từ ${s.fileName.replace(/\.[^/.]+$/, "")}`,
                      );
                      setTopic("Đề kiểm tra");
                      setIsCreateOpen(true);
                    }}
                    className="bg-primary text-foreground border-2 border-foreground font-bold text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                  >
                    <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                    Tạo thư viện
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="border-2 border-foreground font-bold text-xs"
                  >
                    <Link href={`/ocr/preview/${s.id}`}>Xem trước</Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Create Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="border-3 border-foreground bg-white shadow-[6px_6px_0px_hsl(var(--shadow-color))] sm:max-w-md">
          <form onSubmit={handleCreate}>
            <DialogHeader>
              <DialogTitle className="text-2xl font-black uppercase">
                Tạo thư viện mới
              </DialogTitle>
              <DialogDescription className="font-medium text-foreground/80">
                Nhập tên và chủ đề bài kiểm tra để tổ chức câu hỏi hiệu quả.
              </DialogDescription>
            </DialogHeader>

            {errorMessage && (
              <div className="mt-4 rounded border-2 border-destructive bg-destructive/10 p-3 text-sm font-bold text-destructive">
                {errorMessage}
              </div>
            )}

            <div className="mt-4 space-y-4">
              {availableSources && availableSources.length > 0 && (
                <div className="border-2 border-primary/60 bg-primary/10 p-3">
                  <div className="flex items-center justify-between pb-1">
                    <label className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-foreground">
                      <Sparkles className="h-4 w-4 text-primary" />
                      Nhập từ tài liệu đã có (OCR / JSON / CSV)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          selectedSourceIds.length === availableSources.length
                        ) {
                          setSelectedSourceIds([]);
                        } else {
                          setSelectedSourceIds(
                            availableSources.map((s) => s.id),
                          );
                        }
                      }}
                      className="text-[11px] font-black uppercase text-primary hover:underline cursor-pointer"
                    >
                      {selectedSourceIds.length === availableSources.length
                        ? "Bỏ chọn"
                        : "Chọn tất cả"}
                    </button>
                  </div>

                  <div className="mt-2 max-h-36 overflow-y-auto space-y-1.5 pr-1">
                    {availableSources.map((s) => {
                      const isChecked = selectedSourceIds.includes(s.id);
                      return (
                        <label
                          key={s.id}
                          className={`flex items-center gap-2 p-2 rounded border cursor-pointer text-xs ${
                            isChecked
                              ? "border-foreground bg-primary/30 font-bold"
                              : "border-foreground/30 bg-background hover:bg-muted font-medium"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedSourceIds((prev) => [...prev, s.id]);
                                if (!name.trim()) {
                                  setName(
                                    `Bộ câu hỏi từ ${s.fileName.replace(/\.[^/.]+$/, "")}`,
                                  );
                                }
                              } else {
                                setSelectedSourceIds((prev) =>
                                  prev.filter((id) => id !== s.id),
                                );
                              }
                            }}
                            className="h-3.5 w-3.5 rounded border border-foreground accent-primary"
                          />
                          <span className="truncate flex-1">{s.fileName}</span>
                          <span className="text-[10px] text-muted-foreground shrink-0">
                            {s.mimeType === "application/json"
                              ? "JSON"
                              : s.mimeType === "text/csv"
                                ? "CSV"
                                : "OCR"}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-[11px] font-semibold text-muted-foreground">
                    Đã chọn: <strong>{selectedSourceIds.length}</strong> tài
                    liệu. Hệ thống sẽ tự động gộp tất cả câu hỏi vào thư viện
                    mới.
                  </p>
                </div>
              )}

              <div>
                <label className="text-xs font-bold uppercase tracking-wider">
                  Tên thư viện *
                </label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ví dụ: Kiểm tra 15 phút Toán 10"
                  className="mt-1 border-2 border-foreground font-medium"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider">
                  Chủ đề / Môn học
                </label>
                <Input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Ví dụ: Hàm số bậc hai"
                  className="mt-1 border-2 border-foreground font-medium"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider">
                  Mô tả ngắn
                </label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mô tả mục tiêu, thang điểm hoặc lớp học áp dụng..."
                  className="mt-1 border-2 border-foreground font-medium"
                  rows={3}
                />
              </div>
            </div>

            <DialogFooter className="mt-6 flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateOpen(false)}
                className="border-2 border-foreground font-bold"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-primary text-foreground border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                {isSubmitting ? "Đang tạo..." : "Xác nhận tạo"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog
        open={!!editingLib}
        onOpenChange={(open) => !open && setEditingLib(null)}
      >
        <DialogContent className="border-3 border-foreground bg-white shadow-[6px_6px_0px_hsl(var(--shadow-color))] sm:max-w-md">
          <form onSubmit={handleEdit}>
            <DialogHeader>
              <DialogTitle className="text-2xl font-black uppercase">
                Sửa thư viện
              </DialogTitle>
              <DialogDescription className="font-medium text-foreground/80">
                Chỉnh sửa thông tin tên, chủ đề và mô tả thư viện.
              </DialogDescription>
            </DialogHeader>

            {errorMessage && (
              <div className="mt-4 rounded border-2 border-destructive bg-destructive/10 p-3 text-sm font-bold text-destructive">
                {errorMessage}
              </div>
            )}

            <div className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider">
                  Tên thư viện *
                </label>
                <Input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1 border-2 border-foreground font-medium"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider">
                  Chủ đề / Môn học
                </label>
                <Input
                  value={editTopic}
                  onChange={(e) => setEditTopic(e.target.value)}
                  className="mt-1 border-2 border-foreground font-medium"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider">
                  Mô tả ngắn
                </label>
                <Textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="mt-1 border-2 border-foreground font-medium"
                  rows={3}
                />
              </div>
            </div>

            <DialogFooter className="mt-6 flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingLib(null)}
                className="border-2 border-foreground font-bold"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-primary text-foreground border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                {isSubmitting ? "Đang lưu..." : "Lưu thay đổi"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={!!deletingLib}
        onOpenChange={(open) => !open && setDeletingLib(null)}
      >
        <DialogContent className="border-3 border-foreground bg-white shadow-[6px_6px_0px_hsl(var(--shadow-color))] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black uppercase text-destructive">
              Xác nhận xóa thư viện
            </DialogTitle>
            <DialogDescription className="font-medium text-foreground">
              Bạn có chắc chắn muốn xóa thư viện{" "}
              <strong className="underline">{deletingLib?.name}</strong>? Toàn
              bộ câu hỏi trong thư viện này cũng sẽ bị xóa vĩnh viễn.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="mt-6 flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingLib(null)}
              className="border-2 border-foreground font-bold"
            >
              Hủy
            </Button>
            <Button
              type="button"
              disabled={isSubmitting}
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            >
              {isSubmitting ? "Đang xóa..." : "Xóa vĩnh viễn"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
