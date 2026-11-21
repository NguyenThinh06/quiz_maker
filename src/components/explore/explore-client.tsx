"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  PlayCircle,
  Check,
  Download,
  Share2,
  GraduationCap,
  ArrowLeft,
  User,
  LogIn,
  Filter,
  KeyRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

export interface PublicLibraryItem {
  id: string;
  name: string;
  topic: string | null;
  description: string | null;
  createdAt: string | Date;
  user: {
    id: string;
    name: string | null;
    image: string | null;
  };
  _count: {
    questions: number;
    attempts: number;
  };
}

interface ExploreClientProps {
  initialLibraries: PublicLibraryItem[];
  isLoggedIn: boolean;
  userEmail?: string | null;
}

export function ExploreClient({
  initialLibraries,
  isLoggedIn,
}: ExploreClientProps) {
  const router = useRouter();
  const libraries = initialLibraries;
  const [search, setSearch] = React.useState("");
  const [selectedTopic, setSelectedTopic] = React.useState<string>("ALL");
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  // Clone state
  const [cloneModalItem, setCloneModalItem] =
    React.useState<PublicLibraryItem | null>(null);
  const [cloneName, setCloneName] = React.useState("");
  const [isCloning, setIsCloning] = React.useState(false);
  const [cloneSuccessMsg, setCloneSuccessMsg] = React.useState("");

  // Import by code state
  const [isImportCodeModalOpen, setIsImportCodeModalOpen] =
    React.useState(false);
  const [importCode, setImportCode] = React.useState("");
  const [importCustomName, setImportCustomName] = React.useState("");
  const [isImporting, setIsImporting] = React.useState(false);
  const [importCodeError, setImportCodeError] = React.useState("");
  const [importSuccessMsg, setImportSuccessMsg] = React.useState("");
  const [copiedCodeId, setCopiedCodeId] = React.useState<string | null>(null);

  // Extract unique topics
  const topics = React.useMemo(() => {
    const set = new Set<string>();
    for (const lib of libraries) {
      if (lib.topic) set.add(lib.topic);
    }
    return Array.from(set);
  }, [libraries]);

  // Filter libraries based on search and selected topic
  const filteredLibraries = React.useMemo(() => {
    return libraries.filter((lib) => {
      const matchSearch =
        !search.trim() ||
        lib.name.toLowerCase().includes(search.toLowerCase()) ||
        (lib.topic && lib.topic.toLowerCase().includes(search.toLowerCase())) ||
        (lib.description &&
          lib.description.toLowerCase().includes(search.toLowerCase()));

      const matchTopic =
        selectedTopic === "ALL" ||
        (lib.topic && lib.topic.toLowerCase() === selectedTopic.toLowerCase());

      return matchSearch && matchTopic;
    });
  }, [libraries, search, selectedTopic]);

  const handleCopyLink = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const url = `${window.location.origin}/quiz/take/${id}`;
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      alert("Không thể sao chép liên kết.");
    }
  };

  const openCloneModal = (lib: PublicLibraryItem, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isLoggedIn) {
      router.push(`/login?callbackUrl=/explore`);
      return;
    }
    setCloneModalItem(lib);
    setCloneName(`${lib.name} (Bản sao)`);
  };

  const handleConfirmClone = async () => {
    if (!cloneModalItem) return;
    setIsCloning(true);
    setCloneSuccessMsg("");

    try {
      const res = await fetch(`/api/libraries/${cloneModalItem.id}/clone`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customName: cloneName }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể sao chép bộ đề.");
      }

      setCloneSuccessMsg("Đã sao chép vào thư viện của bạn thành công!");
      setTimeout(() => {
        setCloneModalItem(null);
        setCloneSuccessMsg("");
        router.push(`/library/${data.data.id}`);
      }, 1200);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Đã có lỗi xảy ra");
    } finally {
      setIsCloning(false);
    }
  };

  const handleImportByCode = async () => {
    if (!importCode.trim()) {
      setImportCodeError("Vui lòng nhập mã kho đề hoặc bài kiểm tra.");
      return;
    }
    if (!isLoggedIn) {
      router.push(`/login?callbackUrl=/explore`);
      return;
    }

    setIsImporting(true);
    setImportCodeError("");
    setImportSuccessMsg("");

    try {
      const res = await fetch("/api/libraries/import-by-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: importCode.trim(),
          customName: importCustomName.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể lấy kho đề về.");
      }

      setImportSuccessMsg(
        `Đã sao chép "${data.data.name}" vào thư viện thành công!`,
      );
      setTimeout(() => {
        setIsImportCodeModalOpen(false);
        setImportSuccessMsg("");
        setImportCode("");
        setImportCustomName("");
        router.push(`/library/${data.data.id}`);
      }, 1200);
    } catch (err: unknown) {
      setImportCodeError(
        err instanceof Error ? err.message : "Đã có lỗi xảy ra",
      );
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="mx-auto min-h-screen max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Header / Navigation */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b-3 border-foreground pb-6">
        <div>
          <div className="flex items-center gap-3">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            >
              <Link href="/dashboard">
                <ArrowLeft className="mr-1.5 h-4 w-4" /> Về Dashboard
              </Link>
            </Button>
            <Badge className="bg-primary text-black border-2 border-foreground font-black uppercase">
              Cộng đồng
            </Badge>
          </div>
          <h1 className="mt-2 text-3xl sm:text-4xl font-black uppercase tracking-tight">
            Kho Đề Thi Công Khai 🌐
          </h1>
          <p className="mt-1 text-sm font-semibold text-muted-foreground max-w-2xl">
            Khám phá, làm bài kiểm tra trực tuyến miễn phí hoặc lưu bộ câu hỏi
            về thư viện riêng của bạn để tùy chỉnh.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <Button
            type="button"
            onClick={() => {
              if (!isLoggedIn) {
                router.push(`/login?callbackUrl=/explore`);
                return;
              }
              setIsImportCodeModalOpen(true);
            }}
            className="bg-accent text-accent-foreground font-black uppercase border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-accent/90"
          >
            <KeyRound className="mr-1.5 h-4 w-4 text-primary" /> Nhập mã kho đề
          </Button>

          {isLoggedIn ? (
            <div className="flex items-center gap-2">
              <Button
                asChild
                className="bg-primary text-black font-black uppercase border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
              >
                <Link href="/dashboard">Thư viện của tôi</Link>
              </Button>
            </div>
          ) : (
            <Button
              asChild
              className="bg-primary text-black font-black uppercase border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
            >
              <Link href="/login?callbackUrl=/explore">
                <LogIn className="mr-1.5 h-4 w-4" /> Đăng nhập
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Code Import Banner */}
      <div className="mb-8 rounded-xl border-3 border-foreground bg-accent/20 p-4 sm:p-5 shadow-[4px_4px_0px_hsl(var(--shadow-color))] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-lg border-2 border-foreground bg-primary shrink-0">
            <KeyRound className="h-5 w-5 sm:h-6 sm:w-6 text-black" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black uppercase tracking-tight">
              Bạn có mã chia sẻ từ kho đề khác?
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-muted-foreground">
              Nhập mã chia sẻ bài kiểm tra (Share Code) hoặc mã thư viện để lấy
              toàn bộ câu hỏi về tài khoản của bạn.
            </p>
          </div>
        </div>
        <Button
          type="button"
          onClick={() => {
            if (!isLoggedIn) {
              router.push(`/login?callbackUrl=/explore`);
              return;
            }
            setIsImportCodeModalOpen(true);
          }}
          className="bg-primary text-black font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 text-xs sm:text-sm shrink-0"
        >
          <Download className="mr-1.5 h-4 w-4" /> Nhập mã lấy đề ngay
        </Button>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="mb-8 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-foreground/50" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm kiếm đề thi theo tên, chuyên đề hoặc nội dung..."
              className="pl-11 border-2 border-foreground bg-card font-bold py-5 shadow-[3px_3px_0px_hsl(var(--shadow-color))]"
            />
          </div>
        </div>

        {/* Topic Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs font-black uppercase tracking-wider text-muted-foreground mr-1 flex items-center gap-1">
            <Filter className="h-3.5 w-3.5" /> Chuyên đề:
          </span>
          <button
            type="button"
            onClick={() => setSelectedTopic("ALL")}
            className={`px-3 py-1 text-xs font-black uppercase rounded border-2 border-foreground transition-all cursor-pointer ${
              selectedTopic === "ALL"
                ? "bg-primary text-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                : "bg-card text-foreground hover:bg-muted"
            }`}
          >
            Tất cả ({libraries.length})
          </button>
          {topics.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSelectedTopic(t)}
              className={`px-3 py-1 text-xs font-black uppercase rounded border-2 border-foreground transition-all cursor-pointer ${
                selectedTopic.toLowerCase() === t.toLowerCase()
                  ? "bg-primary text-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                  : "bg-card text-foreground hover:bg-muted"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Public Quizzes */}
      {filteredLibraries.length === 0 ? (
        <Card className="border-3 border-dashed border-foreground bg-card p-12 text-center shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
          <GraduationCap className="mx-auto h-12 w-12 text-foreground/40" />
          <h3 className="mt-4 text-lg font-black uppercase tracking-tight">
            Chưa tìm thấy đề thi công khai phù hợp
          </h3>
          <p className="mt-1 text-sm font-semibold text-muted-foreground">
            {search || selectedTopic !== "ALL"
              ? "Hãy thử đổi từ khóa tìm kiếm hoặc chọn chuyên đề khác."
              : "Hiện chưa có đề thi nào được chia sẻ công khai. Hãy là người đầu tiên công khai một bộ đề!"}
          </p>
          {isLoggedIn && (
            <Button
              asChild
              className="mt-5 bg-primary text-black font-black uppercase border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))]"
            >
              <Link href="/dashboard">Quản lý thư viện của tôi</Link>
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredLibraries.map((lib) => {
            const hasQuestions = lib._count.questions > 0;
            const authorDisplayName = lib.user.name || "Giáo viên";

            return (
              <div
                key={lib.id}
                className="group flex flex-col justify-between rounded-xl border-3 border-foreground bg-card p-5 shadow-[4px_4px_0px_hsl(var(--shadow-color))] hover:-translate-y-1 hover:shadow-[6px_6px_0px_hsl(var(--shadow-color))] transition-all"
              >
                <div>
                  {/* Topic & Question Count */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge className="bg-primary/20 text-foreground border border-foreground font-black uppercase text-[11px]">
                        {lib.topic || "Chung"}
                      </Badge>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigator.clipboard.writeText(lib.id);
                          setCopiedCodeId(lib.id);
                          setTimeout(() => setCopiedCodeId(null), 2000);
                        }}
                        className="px-1.5 py-0.5 rounded border border-foreground bg-background hover:bg-accent text-[10px] font-black uppercase flex items-center gap-1 transition-colors cursor-pointer"
                        title="Sao chép mã kho đề để nhập"
                      >
                        {copiedCodeId === lib.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            <span className="text-emerald-700">Đã chép mã</span>
                          </>
                        ) : (
                          <>
                            <KeyRound className="h-3 w-3 text-muted-foreground" />
                            <span>Mã: {lib.id.slice(0, 8)}...</span>
                          </>
                        )}
                      </button>
                    </div>
                    <span className="text-xs font-bold text-muted-foreground">
                      {lib._count.questions} câu hỏi
                    </span>
                  </div>

                  {/* Title & Description */}
                  <h3 className="text-lg font-black uppercase tracking-tight text-foreground line-clamp-2">
                    {lib.name}
                  </h3>
                  <p className="mt-2 text-xs font-medium text-foreground/80 line-clamp-3 min-h-[3rem]">
                    {lib.description ||
                      "Bộ đề thi trắc nghiệm chia sẻ công khai."}
                  </p>

                  {/* Author & Stats */}
                  <div className="mt-4 pt-3 border-t-2 border-foreground/10 flex items-center justify-between text-xs text-muted-foreground font-semibold">
                    <div className="flex items-center gap-1.5 line-clamp-1">
                      <User className="h-3.5 w-3.5 text-foreground/60 flex-shrink-0" />
                      <span>{authorDisplayName}</span>
                    </div>
                    <span>{lib._count.attempts} lượt thi</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="mt-5 pt-3 border-t-2 border-foreground/10 flex flex-wrap items-center gap-2">
                  {/* Take exam button */}
                  {hasQuestions ? (
                    <Button
                      asChild
                      className="flex-1 bg-success text-black font-black uppercase border-2 border-foreground text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-success/90"
                    >
                      <Link href={`/quiz/take/${lib.id}`}>
                        <PlayCircle className="mr-1.5 h-4 w-4" /> Làm bài
                      </Link>
                    </Button>
                  ) : (
                    <Button
                      disabled
                      variant="outline"
                      className="flex-1 border-2 border-foreground text-xs font-bold opacity-60"
                    >
                      Chưa có câu hỏi
                    </Button>
                  )}

                  {/* Clone button */}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={(e) => openCloneModal(lib, e)}
                    className="border-2 border-foreground text-xs font-bold uppercase shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent"
                    title="Lưu bộ đề này về thư viện cá nhân để chỉnh sửa"
                  >
                    <Download className="mr-1 h-3.5 w-3.5 text-primary" /> Lưu
                    về
                  </Button>

                  {/* Share copy button */}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={(e) => handleCopyLink(lib.id, e)}
                    className="border-2 border-foreground p-2 text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent"
                    title="Sao chép liên kết làm bài thi"
                  >
                    {copiedId === lib.id ? (
                      <Check className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Share2 className="h-4 w-4 text-foreground/80" />
                    )}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Clone Confirmation Modal */}
      <Dialog
        open={!!cloneModalItem}
        onOpenChange={(open) => {
          if (!open) {
            setCloneModalItem(null);
            setCloneSuccessMsg("");
          }
        }}
      >
        <DialogContent className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
              <Download className="h-5 w-5 text-primary" /> Lưu bộ đề về thư
              viện
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold text-muted-foreground">
              Tất cả các câu hỏi và đáp án từ bộ đề công khai này sẽ được sao
              chép vào tài khoản của bạn để bạn có thể tự do chỉnh sửa và thêm
              bớt.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase text-foreground">
                Tên thư viện mới của bạn
              </label>
              <Input
                value={cloneName}
                onChange={(e) => setCloneName(e.target.value)}
                placeholder="Nhập tên bộ đề sao chép..."
                className="border-2 border-foreground font-bold"
              />
            </div>

            {cloneSuccessMsg && (
              <div className="rounded border-2 border-foreground bg-emerald-100 p-3 text-xs font-bold text-emerald-900">
                🎉 {cloneSuccessMsg} Đang chuyển hướng...
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              disabled={isCloning}
              onClick={() => setCloneModalItem(null)}
              className="border-2 border-foreground font-bold"
            >
              Hủy
            </Button>
            <Button
              type="button"
              disabled={isCloning || !cloneName.trim() || !!cloneSuccessMsg}
              onClick={handleConfirmClone}
              className="bg-primary text-black font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            >
              {isCloning ? "Đang sao chép..." : "Xác nhận lưu về"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Import Code Modal */}
      <Dialog
        open={isImportCodeModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            setIsImportCodeModalOpen(false);
            setImportCodeError("");
            setImportSuccessMsg("");
          }
        }}
      >
        <DialogContent className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-primary" /> Nhập mã kho đề
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold text-muted-foreground">
              Nhập mã chia sẻ (Share Code) của bài kiểm tra, mã thư viện hoặc
              đường link chia sẻ để sao chép toàn bộ câu hỏi vào thư viện riêng
              của bạn.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase text-foreground">
                Mã kho đề / Bài kiểm tra / Liên kết *
              </label>
              <Input
                value={importCode}
                onChange={(e) => {
                  setImportCode(e.target.value);
                  setImportCodeError("");
                }}
                placeholder="Ví dụ: abc12345 hoặc link https://..."
                className="border-2 border-foreground font-bold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase text-foreground">
                Tên thư viện mới (Tùy chọn)
              </label>
              <Input
                value={importCustomName}
                onChange={(e) => setImportCustomName(e.target.value)}
                placeholder="Để trống để dùng tên mặc định..."
                className="border-2 border-foreground font-bold"
              />
            </div>

            {importCodeError && (
              <div className="rounded border-2 border-foreground bg-destructive/15 p-3 text-xs font-bold text-destructive">
                ⚠️ {importCodeError}
              </div>
            )}

            {importSuccessMsg && (
              <div className="rounded border-2 border-foreground bg-emerald-100 p-3 text-xs font-bold text-emerald-900">
                🎉 {importSuccessMsg} Đang chuyển hướng...
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              disabled={isImporting}
              onClick={() => setIsImportCodeModalOpen(false)}
              className="border-2 border-foreground font-bold"
            >
              Hủy
            </Button>
            <Button
              type="button"
              disabled={isImporting || !importCode.trim() || !!importSuccessMsg}
              onClick={handleImportByCode}
              className="bg-primary text-black font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            >
              {isImporting ? "Đang xử lý..." : "Lấy kho đề về"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
