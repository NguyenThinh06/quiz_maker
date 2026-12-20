"use client";

import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowLeft,
  Plus,
  FileQuestion,
  FileCheck,
  Sparkles,
  Globe,
  Lock,
  KeyRound,
} from "lucide-react";
import type { ExamItem } from "@/components/exam/library-exams-list";
import { QuestionCard } from "@/components/library/question-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { QuestionType } from "@prisma/client";
import { toast } from "sonner";

const CreateExamDialog = dynamic(
  () =>
    import("@/components/exam/create-exam-dialog").then(
      (mod) => mod.CreateExamDialog,
    ),
  { ssr: false },
);

const LibraryExamsList = dynamic(
  () =>
    import("@/components/exam/library-exams-list").then(
      (mod) => mod.LibraryExamsList,
    ),
  { ssr: false },
);

const QuestionFormDialog = dynamic(
  () =>
    import("@/components/library/question-form-dialog").then(
      (mod) => mod.QuestionFormDialog,
    ),
  { ssr: false },
);

const LibraryShareDialog = dynamic(
  () =>
    import("@/components/library/library-share-dialog").then(
      (mod) => mod.LibraryShareDialog,
    ),
  { ssr: false },
);

export interface QuestionOptionItem {
  id: string;
  text: string;
}

export interface QuestionItem {
  id: string;
  libraryId: string;
  text: string;
  imageUrl?: string | null;
  type: QuestionType;
  options: QuestionOptionItem[] | unknown;
  correctAnswer: string;
  explanation: string | null;
  points?: number;
  orderIndex: number;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface LibraryDetail {
  id: string;
  name: string;
  topic: string | null;
  description: string | null;
  isPublic?: boolean;
  shareCode?: string | null;
}

interface QuestionManagerClientProps {
  library: LibraryDetail;
  initialQuestions: QuestionItem[];
  initialExams?: ExamItem[];
}

export function QuestionManagerClient({
  library,
  initialQuestions,
  initialExams,
}: QuestionManagerClientProps) {
  const [questions, setQuestions] =
    React.useState<QuestionItem[]>(initialQuestions);

  // Exam states
  const [isCreateExamOpen, setIsCreateExamOpen] = React.useState(false);
  const [libraryExams, setLibraryExams] = React.useState<ExamItem[]>(
    initialExams ?? [],
  );
  const [activeViewTab, setActiveViewTab] = React.useState<
    "questions" | "exams"
  >("questions");

  const fetchExams = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/libraries/${library.id}/exams`);
      if (res.ok) {
        const data = await res.json();
        setLibraryExams(data.data || []);
      }
    } catch (err) {
      console.error("Lỗi tải danh sách bài kiểm tra:", err);
    }
  }, [library.id]);

  const hasInitialExams = initialExams !== undefined;
  React.useEffect(() => {
    if (hasInitialExams) return;
    let isMounted = true;
    fetch(`/api/libraries/${library.id}/exams`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (isMounted && data?.data) {
          setLibraryExams(data.data);
        }
      })
      .catch((err) => {
        console.error("Lỗi tải danh sách bài kiểm tra:", err);
      });

    return () => {
      isMounted = false;
    };
  }, [library.id, hasInitialExams]);

  // Sharing & Public state
  const [isPublic, setIsPublic] = React.useState<boolean>(
    Boolean(library.isPublic),
  );
  const [shareCode, setShareCode] = React.useState<string | null>(
    library.shareCode || null,
  );
  const [isShareModalOpen, setIsShareModalOpen] =
    React.useState<boolean>(false);
  const [isUpdatingShare, setIsUpdatingShare] = React.useState<boolean>(false);
  const [shareFeedback, setShareFeedback] = React.useState<string>("");
  const [copiedCode, setCopiedCode] = React.useState<boolean>(false);

  const handleUpdateSharing = async (mode: "PUBLIC" | "CODE" | "PRIVATE") => {
    setIsUpdatingShare(true);
    setShareFeedback("");
    try {
      const res = await fetch(`/api/libraries/${library.id}/public`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shareMode: mode }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể cập nhật trạng thái chia sẻ");
      }

      setIsPublic(Boolean(data.data?.isPublic));
      setShareCode(data.data?.shareCode || null);
      setShareFeedback(data.message || "Đã cập nhật trạng thái chia sẻ.");
      setTimeout(() => setShareFeedback(""), 5000);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Đã có lỗi xảy ra");
    } finally {
      setIsUpdatingShare(false);
    }
  };

  const handleCopyShareCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  // Create / Edit modal state
  const [isOpenModal, setIsOpenModal] = React.useState(false);
  const [editingQuestion, setEditingQuestion] =
    React.useState<QuestionItem | null>(null);
  const [isDistributingPoints, setIsDistributingPoints] =
    React.useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Delete modal state
  const [deletingQuestion, setDeletingQuestion] =
    React.useState<QuestionItem | null>(null);

  // Import sources modal state
  const [isImportModalOpen, setIsImportModalOpen] = React.useState(false);
  const [availableSources, setAvailableSources] = React.useState<
    Array<{ id: string; fileName: string; mimeType: string; status: string }>
  >([]);
  const [selectedSourceIds, setSelectedSourceIds] = React.useState<string[]>(
    [],
  );
  const [isLoadingSources, setIsLoadingSources] = React.useState(false);
  const [isImporting, setIsImporting] = React.useState(false);
  const [importError, setImportError] = React.useState("");

  const totalLibraryPoints = React.useMemo(() => {
    const sum = questions.reduce((acc, q) => acc + (q.points ?? 1.0), 0);
    return Math.round(sum * 100) / 100;
  }, [questions]);

  const handleDistributeEvenly = async () => {
    if (questions.length === 0) return;
    const perQ = Math.round((10 / questions.length) * 100) / 100;
    const safePoints = Math.max(0.05, Math.min(10.0, perQ));

    if (
      !confirm(
        `Bạn có chắc chắn muốn chia đều 10 điểm cho toàn bộ ${questions.length} câu hỏi? Mỗi câu sẽ nhận ${safePoints} điểm.`,
      )
    ) {
      return;
    }

    setIsDistributingPoints(true);
    try {
      const res = await fetch(`/api/libraries/${library.id}/questions`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "distribute_evenly" }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || "Không thể chia đều điểm số.");
      }

      const json = await res.json();
      if (Array.isArray(json.data)) {
        setQuestions(json.data);
      } else {
        setQuestions((prev) => prev.map((q) => ({ ...q, points: safePoints })));
      }

      toast.success(
        `Đã chia đều 10 điểm cho ${questions.length} câu (Mỗi câu = ${safePoints} điểm)!`,
      );
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Lỗi khi chia đều điểm.",
      );
    } finally {
      setIsDistributingPoints(false);
    }
  };

  const openImportModal = async () => {
    setIsImportModalOpen(true);
    setIsLoadingSources(true);
    setImportError("");
    setSelectedSourceIds([]);
    try {
      const res = await fetch("/api/sources");
      if (!res.ok) throw new Error("Không thể tải danh sách tài liệu");
      const json = await res.json();
      const allSources = json.data || json.sources || [];
      const completed = allSources.filter(
        (s: { status: string }) => s.status === "COMPLETED",
      );
      setAvailableSources(completed);
    } catch (err: unknown) {
      setImportError(
        err instanceof Error ? err.message : "Lỗi tải danh sách tài liệu.",
      );
    } finally {
      setIsLoadingSources(false);
    }
  };

  const handleImportSources = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSourceIds.length === 0) {
      setImportError("Vui lòng chọn ít nhất 1 tài liệu để nhập câu hỏi.");
      return;
    }
    setIsImporting(true);
    setImportError("");
    try {
      const res = await fetch(`/api/libraries/${library.id}/import-sources`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceIds: selectedSourceIds }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể nhập tài liệu vào thư viện.");
      }
      // Re-fetch questions
      const qRes = await fetch(`/api/libraries/${library.id}/questions`);
      if (qRes.ok) {
        const qData = await qRes.json();
        setQuestions(qData.data || []);
      }
      setIsImportModalOpen(false);
    } catch (err: unknown) {
      setImportError(
        err instanceof Error
          ? err.message
          : "Đã có lỗi xảy ra khi nhập tài liệu.",
      );
    } finally {
      setIsImporting(false);
    }
  };

  const openCreateModal = React.useCallback(() => {
    setEditingQuestion(null);
    setIsOpenModal(true);
  }, []);

  const openEditModal = React.useCallback((q: QuestionItem) => {
    setEditingQuestion(q);
    setIsOpenModal(true);
  }, []);

  const handleRequestDelete = React.useCallback((q: QuestionItem) => {
    setDeletingQuestion(q);
  }, []);

  const handleQuestionSaved = React.useCallback(
    (saved: QuestionItem, isEdit: boolean, regradedAttemptsCount?: number) => {
      if (isEdit) {
        setQuestions((prev) =>
          prev.map((q) => (q.id === saved.id ? saved : q)),
        );
        if (
          typeof regradedAttemptsCount === "number" &&
          regradedAttemptsCount > 0
        ) {
          toast.success(
            `Đã cập nhật câu hỏi và chấm lại điểm cho ${regradedAttemptsCount} bài làm!`,
          );
        }
      } else {
        setQuestions((prev) => [...prev, saved]);
      }
    },
    [],
  );

  const handleDelete = async () => {
    if (!deletingQuestion) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/questions/${deletingQuestion.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Không thể xóa câu hỏi");
      }

      setQuestions((prev) => prev.filter((q) => q.id !== deletingQuestion.id));
      setDeletingQuestion(null);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Không thể xóa câu hỏi");
    } finally {
      setIsSubmitting(false);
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

      {/* Library info banner */}
      <header className="border-3 border-foreground bg-card p-6 shadow-[4px_4px_0px_hsl(var(--shadow-color))] sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <Badge className="bg-primary text-black border-2 border-foreground font-bold uppercase">
                {library.topic || "Chung"}
              </Badge>
              {isPublic ? (
                <Badge className="bg-emerald-400 text-black border-2 border-foreground font-black uppercase flex items-center gap-1 shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                  <Globe className="h-3.5 w-3.5" /> Đề thi công khai
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="border-2 border-foreground font-black uppercase flex items-center gap-1 bg-muted/60 text-foreground"
                >
                  <Lock className="h-3.5 w-3.5" /> Đề riêng tư
                </Badge>
              )}
              <span className="text-sm font-bold text-foreground/80">
                {questions.length} câu hỏi
              </span>
            </div>
            <h1 className="mt-2 text-3xl font-black uppercase tracking-tight sm:text-4xl">
              {library.name}
            </h1>
            <p className="mt-1 max-w-2xl text-sm font-medium text-foreground/80">
              {library.description || "Chưa có mô tả cho thư viện này."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Share / Public Settings Button */}
            <Button
              type="button"
              variant="outline"
              disabled={isUpdatingShare}
              onClick={() => setIsShareModalOpen(true)}
              className={`border-2 border-foreground font-black uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))] transition-all ${
                isPublic
                  ? "bg-emerald-300 hover:bg-emerald-400 text-black"
                  : shareCode
                    ? "bg-sky-300 hover:bg-sky-400 text-black"
                    : "bg-background hover:bg-muted text-foreground"
              }`}
            >
              {isPublic ? (
                <>
                  <Globe className="mr-1.5 h-4 w-4 text-emerald-950" /> Đang
                  công khai
                </>
              ) : shareCode ? (
                <>
                  <KeyRound className="mr-1.5 h-4 w-4 text-sky-950" /> Mã chia
                  sẻ: {shareCode}
                </>
              ) : (
                <>
                  <Globe className="mr-1.5 h-4 w-4 text-muted-foreground" /> Bật
                  công khai / Chia sẻ
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={openImportModal}
              className="border-2 border-foreground font-bold uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-accent"
            >
              <Sparkles className="mr-2 h-4 w-4 text-primary" />
              Nhập từ tài liệu
            </Button>

            <Button
              onClick={openCreateModal}
              className="bg-primary text-black border-2 border-foreground font-bold uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))]"
            >
              <Plus className="mr-2 h-4 w-4" />
              Thêm câu hỏi
            </Button>

            {questions.length > 0 && (
              <Button
                type="button"
                onClick={() => setIsCreateExamOpen(true)}
                className="bg-primary text-black border-2 border-foreground font-black uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
              >
                <FileCheck className="mr-2 h-4 w-4" />
                Tạo bài kiểm tra
              </Button>
            )}
          </div>
        </div>

        {shareFeedback && (
          <div className="mt-4 rounded border-2 border-foreground bg-primary/20 p-3 text-sm font-bold text-foreground">
            📢 {shareFeedback}
          </div>
        )}
      </header>

      {/* View Tabs */}
      <div className="mt-8 flex flex-wrap items-center gap-2 border-b-2 border-foreground pb-2">
        <button
          type="button"
          onClick={() => setActiveViewTab("questions")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 border-foreground font-black uppercase text-xs sm:text-sm transition-all cursor-pointer ${
            activeViewTab === "questions"
              ? "bg-primary text-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
              : "bg-muted text-foreground hover:bg-accent/40"
          }`}
        >
          <FileQuestion className="h-4 w-4" />
          Ngân hàng câu hỏi ({questions.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveViewTab("exams")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 border-foreground font-black uppercase text-xs sm:text-sm transition-all cursor-pointer ${
            activeViewTab === "exams"
              ? "bg-primary text-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
              : "bg-muted text-foreground hover:bg-accent/40"
          }`}
        >
          <FileCheck className="h-4 w-4" />
          Bài kiểm tra đã tạo ({libraryExams.length})
        </button>
      </div>

      {activeViewTab === "questions" ? (
        <section className="mt-6">
          <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-foreground flex items-center gap-2">
                <span>Danh sách câu hỏi ({questions.length})</span>
                {questions.length > 0 && (
                  <span className="rounded-lg border-2 border-foreground bg-primary/20 px-2.5 py-0.5 text-xs font-black text-foreground">
                    Tổng: {totalLibraryPoints} đ
                  </span>
                )}
              </h2>
              {questions.length > 0 && (
                <p className="text-xs font-medium text-muted-foreground mt-0.5">
                  {totalLibraryPoints === 10 ? (
                    <span className="text-success font-black">
                      ✓ Chuẩn thang điểm 10 tuyệt đối
                    </span>
                  ) : (
                    <span>
                      Tổng điểm hiện tại: <strong>{totalLibraryPoints}đ</strong>
                      . Hệ thống tự động quy về Thang điểm 10 khi thi, hoặc bấm
                      chia đều 10đ bên cạnh.
                    </span>
                  )}
                </p>
              )}
            </div>

            {questions.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDistributeEvenly}
                disabled={isDistributingPoints}
                className="border-2 border-foreground font-black text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))] shrink-0 hover:bg-primary/20 cursor-pointer"
                title={`Chia đều 10 điểm cho ${questions.length} câu hỏi`}
              >
                <Sparkles className="mr-1.5 h-3.5 w-3.5 text-primary" />
                {isDistributingPoints
                  ? "Đang chia đều..."
                  : `⚡ Chia đều 10đ (${(10 / questions.length).toFixed(2)}đ/câu)`}
              </Button>
            )}
          </div>

          {questions.length === 0 ? (
            <Card className="border-3 border-dashed border-foreground bg-card p-12 text-center shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
              <FileQuestion className="mx-auto h-12 w-12 text-foreground/60" />
              <h3 className="mt-4 text-xl font-bold uppercase">
                Thư viện chưa có câu hỏi
              </h3>
              <p className="mt-2 text-foreground/80">
                Nhấn &quot;Thêm câu hỏi&quot; để bắt đầu soạn câu hỏi trắc
                nghiệm hoặc đúng/sai cho đề thi này.
              </p>
              <Button
                onClick={openCreateModal}
                className="mt-6 bg-primary text-black font-bold uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))]"
              >
                <Plus className="mr-2 h-4 w-4" />
                Soạn câu hỏi ngay
              </Button>
            </Card>
          ) : (
            <div className="space-y-6">
              {questions.map((q, index) => (
                <QuestionCard
                  key={q.id}
                  question={q}
                  index={index}
                  onEdit={openEditModal}
                  onDelete={handleRequestDelete}
                />
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-black uppercase tracking-tight">
                Bài kiểm tra đã tạo ({libraryExams.length})
              </h2>
              <p className="text-xs font-semibold text-muted-foreground mt-0.5">
                Các bài kiểm tra riêng biệt được tạo từ thư viện này kèm link
                chia sẻ và bảng xếp hạng
              </p>
            </div>
            {questions.length > 0 && (
              <Button
                type="button"
                onClick={() => setIsCreateExamOpen(true)}
                className="bg-primary text-black border-2 border-foreground font-black uppercase text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Tạo bài kiểm tra mới
              </Button>
            )}
          </div>

          <LibraryExamsList
            libraryId={library.id}
            exams={libraryExams}
            onOpenCreateExam={() => setIsCreateExamOpen(true)}
            onExamDeleted={() => fetchExams()}
            onExamUpdated={() => fetchExams()}
          />
        </section>
      )}

      {/* Add / Edit Question Dialog (Lazy-loaded) */}
      {isOpenModal && (
        <QuestionFormDialog
          key={editingQuestion?.id ?? "new"}
          open={isOpenModal}
          onOpenChange={setIsOpenModal}
          libraryId={library.id}
          editingQuestion={editingQuestion}
          onSaved={handleQuestionSaved}
        />
      )}

      {/* Delete Question Dialog */}
      <Dialog
        open={!!deletingQuestion}
        onOpenChange={(open) => !open && setDeletingQuestion(null)}
      >
        <DialogContent className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black uppercase text-destructive">
              Xác nhận xóa câu hỏi
            </DialogTitle>
            <DialogDescription className="font-medium text-foreground">
              Bạn có chắc chắn muốn xóa câu hỏi này khỏi thư viện? Hành động này
              không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="mt-6 flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingQuestion(null)}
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

      {/* Import Sources Dialog */}
      <Dialog open={isImportModalOpen} onOpenChange={setIsImportModalOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] sm:max-w-lg">
          <form onSubmit={handleImportSources}>
            <DialogHeader>
              <DialogTitle className="text-xl sm:text-2xl font-black uppercase flex items-center gap-2 pr-8">
                <Sparkles className="h-6 w-6 shrink-0 text-primary" />
                Nhập câu hỏi từ tài liệu
              </DialogTitle>
              <DialogDescription className="font-medium text-foreground/80">
                Chọn một hoặc nhiều tài liệu Excel / JSON / CSV để tự động bóc
                tách và thêm câu hỏi vào thư viện này.
              </DialogDescription>
            </DialogHeader>

            {importError && (
              <div className="mt-4 rounded border-2 border-destructive bg-destructive/10 p-3 text-sm font-bold text-destructive">
                {importError}
              </div>
            )}

            <div className="mt-4 space-y-4">
              {isLoadingSources ? (
                <div className="py-8 text-center text-sm font-bold text-muted-foreground">
                  Đang tải danh sách tài liệu...
                </div>
              ) : availableSources.length === 0 ? (
                <div className="border-2 border-dashed border-foreground/40 bg-muted/40 p-6 text-center">
                  <p className="font-bold text-sm">
                    Chưa có tài liệu nào sẵn sàng.
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Vui lòng nhập tài liệu (Excel, JSON, CSV) trong mục
                    &quot;Tải tài liệu&quot; trước.
                  </p>
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="mt-4 border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                  >
                    <Link href="/import">Đi đến Tải tài liệu</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b-2 border-foreground/20 pb-2">
                    <span className="text-xs font-black uppercase text-muted-foreground">
                      Tài liệu khả dụng ({availableSources.length})
                    </span>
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
                      className="text-xs font-black uppercase text-foreground hover:underline cursor-pointer"
                    >
                      {selectedSourceIds.length === availableSources.length
                        ? "Bỏ chọn tất cả"
                        : "Chọn tất cả"}
                    </button>
                  </div>

                  <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                    {availableSources.map((s) => {
                      const isChecked = selectedSourceIds.includes(s.id);
                      return (
                        <label
                          key={s.id}
                          className={`flex items-center gap-3 p-3 rounded border-2 cursor-pointer transition ${
                            isChecked
                              ? "border-foreground bg-primary/20 font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                              : "border-foreground/30 hover:border-foreground hover:bg-muted font-medium"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedSourceIds((prev) => [...prev, s.id]);
                              } else {
                                setSelectedSourceIds((prev) =>
                                  prev.filter((id) => id !== s.id),
                                );
                              }
                            }}
                            className="h-4 w-4 rounded border-2 border-foreground accent-primary"
                          />
                          <div className="flex-1 truncate">
                            <span className="block truncate text-sm font-bold">
                              {s.fileName}
                            </span>
                            <span className="text-[11px] text-muted-foreground">
                              {s.mimeType === "application/json"
                                ? "Tệp JSON"
                                : s.mimeType === "text/csv"
                                  ? "Tệp CSV"
                                  : "Tài liệu đã nhập"}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <DialogFooter className="mt-6 flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsImportModalOpen(false)}
                className="border-2 border-foreground font-bold"
              >
                Hủy
              </Button>
              {availableSources.length > 0 && (
                <Button
                  type="submit"
                  disabled={isImporting || selectedSourceIds.length === 0}
                  className="bg-primary text-black border-2 border-foreground font-bold uppercase shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                >
                  {isImporting
                    ? "Đang nhập..."
                    : `Nhập ${selectedSourceIds.length} tài liệu đã chọn`}
                </Button>
              )}
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Share Settings Dialog (Lazy-loaded) */}
      {isShareModalOpen && (
        <LibraryShareDialog
          open={isShareModalOpen}
          onOpenChange={setIsShareModalOpen}
          libraryName={library.name}
          isPublic={isPublic}
          shareCode={shareCode}
          isUpdatingShare={isUpdatingShare}
          copiedCode={copiedCode}
          onUpdateSharing={handleUpdateSharing}
          onCopyShareCode={handleCopyShareCode}
        />
      )}

      {/* Create Exam Dialog (Lazy-loaded) */}
      {isCreateExamOpen && (
        <CreateExamDialog
          open={isCreateExamOpen}
          onOpenChange={setIsCreateExamOpen}
          libraryId={library.id}
          libraryName={library.name}
          totalQuestions={questions.length}
          onExamCreated={() => {
            fetchExams();
            setActiveViewTab("exams");
          }}
        />
      )}
    </div>
  );
}
