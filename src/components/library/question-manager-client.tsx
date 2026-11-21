"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  XCircle,
  HelpCircle,
  FileQuestion,
  FileCheck,
  Sparkles,
  Globe,
  Lock,
  KeyRound,
  Copy,
  Check,
} from "lucide-react";
import { CreateExamDialog } from "@/components/exam/create-exam-dialog";
import {
  LibraryExamsList,
  ExamItem,
} from "@/components/exam/library-exams-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { QuestionType } from "@prisma/client";

export interface QuestionOptionItem {
  id: string;
  text: string;
}

export interface QuestionItem {
  id: string;
  libraryId: string;
  text: string;
  type: QuestionType;
  options: QuestionOptionItem[] | unknown;
  correctAnswer: string;
  explanation: string | null;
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
}

export function QuestionManagerClient({
  library,
  initialQuestions,
}: QuestionManagerClientProps) {
  const [questions, setQuestions] =
    React.useState<QuestionItem[]>(initialQuestions);

  // Exam states
  const [isCreateExamOpen, setIsCreateExamOpen] = React.useState(false);
  const [libraryExams, setLibraryExams] = React.useState<ExamItem[]>([]);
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

  React.useEffect(() => {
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
  }, [library.id]);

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

  const [questionText, setQuestionText] = React.useState("");
  const [questionType, setQuestionType] = React.useState<QuestionType>(
    QuestionType.MULTIPLE_CHOICE,
  );
  const [options, setOptions] = React.useState<QuestionOptionItem[]>([
    { id: "A", text: "" },
    { id: "B", text: "" },
    { id: "C", text: "" },
    { id: "D", text: "" },
  ]);
  const [correctAnswer, setCorrectAnswer] = React.useState("A");
  const [explanation, setExplanation] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState("");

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

  const openCreateModal = () => {
    setEditingQuestion(null);
    setQuestionText("");
    setQuestionType(QuestionType.MULTIPLE_CHOICE);
    setOptions([
      { id: "A", text: "" },
      { id: "B", text: "" },
      { id: "C", text: "" },
      { id: "D", text: "" },
    ]);
    setCorrectAnswer("A");
    setExplanation("");
    setErrorMessage("");
    setIsOpenModal(true);
  };

  const openEditModal = (q: QuestionItem) => {
    setEditingQuestion(q);
    setQuestionText(q.text);
    setQuestionType(q.type);

    if (q.type === QuestionType.TRUE_FALSE) {
      const lower = (q.correctAnswer || "true").toLowerCase();
      setCorrectAnswer(
        lower.includes("f") || lower === "sai" ? "false" : "true",
      );
      setOptions([
        { id: "true", text: "Đúng" },
        { id: "false", text: "Sai" },
      ]);
    } else {
      const parsedOptions = Array.isArray(q.options)
        ? (q.options as QuestionOptionItem[])
        : [];
      setOptions(parsedOptions);
      setCorrectAnswer(q.correctAnswer);
    }

    setExplanation(q.explanation || "");
    setErrorMessage("");
    setIsOpenModal(true);
  };

  const handleTypeChange = (newType: QuestionType) => {
    setQuestionType(newType);
    if (newType === QuestionType.TRUE_FALSE) {
      setOptions([
        { id: "true", text: "Đúng" },
        { id: "false", text: "Sai" },
      ]);
      setCorrectAnswer("true");
    } else {
      setOptions([
        { id: "A", text: "" },
        { id: "B", text: "" },
        { id: "C", text: "" },
        { id: "D", text: "" },
      ]);
      setCorrectAnswer("A");
    }
  };

  const updateOptionText = (index: number, text: string) => {
    setOptions((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], text };
      return next;
    });
  };

  const addOption = () => {
    if (options.length >= 6) return;
    const nextChar = String.fromCharCode(65 + options.length);
    setOptions((prev) => [...prev, { id: nextChar, text: "" }]);
  };

  const removeOption = (index: number) => {
    if (options.length <= 2) return;
    const removedId = options[index].id;
    const next = options.filter((_, i) => i !== index);
    setOptions(next);
    if (correctAnswer === removedId && next.length > 0) {
      setCorrectAnswer(next[0].id);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim()) {
      setErrorMessage("Nội dung câu hỏi không được để trống");
      return;
    }

    // Verify option texts
    for (const opt of options) {
      if (!opt.text.trim()) {
        setErrorMessage(`Lựa chọn (${opt.id}) không được để trống`);
        return;
      }
    }

    if (!correctAnswer) {
      setErrorMessage("Vui lòng chọn đáp án đúng");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    const payload = {
      text: questionText,
      type: questionType,
      options,
      correctAnswer,
      explanation: explanation.trim() || undefined,
    };

    try {
      if (editingQuestion) {
        const res = await fetch(`/api/questions/${editingQuestion.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Không thể cập nhật câu hỏi");
        }

        const { data } = await res.json();
        setQuestions((prev) =>
          prev.map((q) => (q.id === editingQuestion.id ? data : q)),
        );
      } else {
        const res = await fetch(`/api/libraries/${library.id}/questions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Không thể tạo câu hỏi");
        }

        const { data } = await res.json();
        setQuestions((prev) => [...prev, data]);
      }

      setIsOpenModal(false);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Đã có lỗi xảy ra");
    } finally {
      setIsSubmitting(false);
    }
  };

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
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-2xl font-black uppercase tracking-tight">
              Danh sách câu hỏi ({questions.length})
            </h2>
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
              {questions.map((q, index) => {
                const opts = Array.isArray(q.options)
                  ? (q.options as QuestionOptionItem[])
                  : [];

                return (
                  <Card
                    key={q.id}
                    className="border-3 border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))]"
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className="border-2 border-foreground font-black"
                          >
                            Câu {index + 1}
                          </Badge>
                          <Badge className="bg-info text-black border-2 border-foreground font-bold">
                            {q.type === QuestionType.MULTIPLE_CHOICE
                              ? "Trắc nghiệm"
                              : "Đúng / Sai"}
                          </Badge>
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => openEditModal(q)}
                            className="h-8 w-8 border-2 border-foreground hover:bg-accent"
                            title="Sửa câu hỏi"
                          >
                            <Edit3 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => setDeletingQuestion(q)}
                            className="h-8 w-8 border-2 border-foreground hover:bg-destructive hover:text-white"
                            title="Xóa câu hỏi"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      <CardTitle className="mt-3 text-lg font-bold">
                        {q.text}
                      </CardTitle>
                    </CardHeader>

                    <CardContent className="pt-2">
                      <div className="grid gap-2 sm:grid-cols-2">
                        {opts.map((opt) => {
                          const isCorrect = opt.id === q.correctAnswer;
                          const isTrueFalse =
                            q.type === QuestionType.TRUE_FALSE;
                          const badgeLabel = isTrueFalse
                            ? opt.id.toLowerCase() === "true"
                              ? "Đ"
                              : "S"
                            : opt.id.toUpperCase();
                          return (
                            <div
                              key={opt.id}
                              className={`flex items-center justify-between rounded border-2 border-foreground p-3 font-medium transition ${
                                isCorrect
                                  ? "bg-success/20 border-foreground font-bold"
                                  : "bg-card hover:bg-muted"
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="flex h-7 w-7 items-center justify-center rounded border border-foreground bg-foreground text-xs font-black text-background shrink-0">
                                  {badgeLabel}
                                </span>
                                <span>{opt.text}</span>
                              </div>
                              {isCorrect && (
                                <CheckCircle2 className="h-5 w-5 text-foreground shrink-0" />
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {q.explanation && (
                        <div className="mt-4 flex items-start gap-2 rounded border-2 border-foreground bg-accent/20 p-3 text-sm text-foreground">
                          <HelpCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <div>
                            <strong className="block font-bold">
                              Giải thích:
                            </strong>
                            <span>{q.explanation}</span>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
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
          />
        </section>
      )}

      {/* Add / Edit Question Dialog */}
      <Dialog open={isOpenModal} onOpenChange={setIsOpenModal}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] sm:max-w-2xl">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle className="text-2xl font-black uppercase">
                {editingQuestion ? "Sửa câu hỏi" : "Thêm câu hỏi mới"}
              </DialogTitle>
              <DialogDescription className="font-medium text-foreground/80">
                Soạn câu hỏi, các phương án lựa chọn và đánh dấu đáp án chính
                xác.
              </DialogDescription>
            </DialogHeader>

            {errorMessage && (
              <div className="mt-4 rounded border-2 border-destructive bg-destructive/10 p-3 text-sm font-bold text-destructive">
                {errorMessage}
              </div>
            )}

            <div className="mt-4 space-y-4">
              {/* Type selector */}
              <div>
                <Label className="text-xs font-bold uppercase tracking-wider">
                  Loại câu hỏi
                </Label>
                <div className="mt-2 flex gap-4">
                  <Button
                    type="button"
                    variant={
                      questionType === QuestionType.MULTIPLE_CHOICE
                        ? "default"
                        : "outline"
                    }
                    onClick={() =>
                      handleTypeChange(QuestionType.MULTIPLE_CHOICE)
                    }
                    className="border-2 border-foreground font-bold"
                  >
                    Nhiều lựa chọn (Trắc nghiệm)
                  </Button>
                  <Button
                    type="button"
                    variant={
                      questionType === QuestionType.TRUE_FALSE
                        ? "default"
                        : "outline"
                    }
                    onClick={() => handleTypeChange(QuestionType.TRUE_FALSE)}
                    className="border-2 border-foreground font-bold"
                  >
                    Đúng / Sai
                  </Button>
                </div>
              </div>

              {/* Question Text */}
              <div>
                <Label className="text-xs font-bold uppercase tracking-wider">
                  Nội dung câu hỏi *
                </Label>
                <Textarea
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder="Nhập nội dung câu hỏi..."
                  className="mt-1 border-2 border-foreground font-medium"
                  rows={3}
                  required
                />
              </div>

              {/* Options */}
              <div>
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold uppercase tracking-wider">
                    Các lựa chọn &amp; Đáp án đúng *
                  </Label>
                  {questionType === QuestionType.MULTIPLE_CHOICE &&
                    options.length < 6 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addOption}
                        className="h-7 border-2 border-foreground text-xs font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                      >
                        + Thêm lựa chọn
                      </Button>
                    )}
                </div>

                {questionType === QuestionType.TRUE_FALSE ? (
                  <div className="mt-3 space-y-3">
                    <p className="text-xs font-semibold text-muted-foreground">
                      * Nhấp chọn trực tiếp thẻ để đánh dấu nhận định trên là{" "}
                      <strong>ĐÚNG</strong> hoặc <strong>SAI</strong>:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* TRUE Card */}
                      <button
                        type="button"
                        onClick={() => {
                          setCorrectAnswer("true");
                          setOptions([
                            { id: "true", text: "Đúng" },
                            { id: "false", text: "Sai" },
                          ]);
                        }}
                        className={`flex items-center gap-3 p-4 rounded border-3 transition-all cursor-pointer text-left ${
                          correctAnswer?.toLowerCase() === "true"
                            ? "border-foreground bg-success/20 font-black shadow-[4px_4px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                            : "border-foreground/40 bg-card hover:border-foreground hover:bg-muted font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                        }`}
                      >
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded border-2 border-foreground font-black ${
                            correctAnswer?.toLowerCase() === "true"
                              ? "bg-foreground text-background"
                              : "bg-muted text-foreground"
                          }`}
                        >
                          <CheckCircle2 className="h-6 w-6 text-success" />
                        </div>
                        <div className="flex-1">
                          <div className="text-base font-black uppercase flex items-center gap-2">
                            <span>ĐÚNG (True)</span>
                            {correctAnswer?.toLowerCase() === "true" && (
                              <Badge className="bg-success text-black border border-foreground text-[10px] font-black uppercase">
                                Đáp án đúng
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs font-medium text-muted-foreground mt-0.5">
                            Khẳng định này là chính xác
                          </p>
                        </div>
                      </button>

                      {/* FALSE Card */}
                      <button
                        type="button"
                        onClick={() => {
                          setCorrectAnswer("false");
                          setOptions([
                            { id: "true", text: "Đúng" },
                            { id: "false", text: "Sai" },
                          ]);
                        }}
                        className={`flex items-center gap-3 p-4 rounded border-3 transition-all cursor-pointer text-left ${
                          correctAnswer?.toLowerCase() === "false"
                            ? "border-foreground bg-destructive/15 font-black shadow-[4px_4px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                            : "border-foreground/40 bg-card hover:border-foreground hover:bg-muted font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                        }`}
                      >
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded border-2 border-foreground font-black ${
                            correctAnswer?.toLowerCase() === "false"
                              ? "bg-foreground text-background"
                              : "bg-muted text-foreground"
                          }`}
                        >
                          <XCircle className="h-6 w-6 text-destructive" />
                        </div>
                        <div className="flex-1">
                          <div className="text-base font-black uppercase flex items-center gap-2">
                            <span>SAI (False)</span>
                            {correctAnswer?.toLowerCase() === "false" && (
                              <Badge className="bg-destructive text-white border border-foreground text-[10px] font-black uppercase">
                                Đáp án đúng
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs font-medium text-muted-foreground mt-0.5">
                            Khẳng định này là không chính xác
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <RadioGroup
                      value={correctAnswer}
                      onValueChange={setCorrectAnswer}
                      className="mt-2 space-y-2"
                    >
                      {options.map((opt, idx) => (
                        <div
                          key={opt.id}
                          className="flex items-center gap-3 rounded border-2 border-foreground bg-card p-2.5 shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                        >
                          <RadioGroupItem
                            value={opt.id}
                            id={`opt-${opt.id}`}
                            className="border-2 border-foreground h-5 w-5"
                          />
                          <span className="flex min-w-8 h-8 px-2 shrink-0 items-center justify-center rounded border-2 border-foreground bg-foreground font-black text-background text-sm">
                            {opt.id}
                          </span>
                          <Input
                            value={opt.text}
                            onChange={(e) =>
                              updateOptionText(idx, e.target.value)
                            }
                            placeholder={`Nội dung phương án ${opt.id}...`}
                            className="flex-1 border-2 border-foreground font-medium"
                            required
                          />
                          {options.length > 2 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => removeOption(idx)}
                              className="h-8 w-8 text-destructive hover:bg-destructive/10 shrink-0"
                              title="Xóa lựa chọn này"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      ))}
                    </RadioGroup>
                    <p className="mt-1.5 text-xs font-medium text-foreground/70">
                      * Tích chọn radio tròn phía trước để đánh dấu đáp án ĐÚNG.
                    </p>
                  </div>
                )}
              </div>

              {/* Explanation */}
              <div>
                <Label className="text-xs font-bold uppercase tracking-wider">
                  Lời giải thích chi tiết (Tùy chọn)
                </Label>
                <Textarea
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Giải thích lý do tại sao đáp án này đúng để hỗ trợ người học..."
                  className="mt-1 border-2 border-foreground font-medium"
                  rows={2}
                />
              </div>
            </div>

            <DialogFooter className="mt-6 flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsOpenModal(false)}
                className="border-2 border-foreground font-bold"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-primary text-black border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                {isSubmitting
                  ? "Đang lưu..."
                  : editingQuestion
                    ? "Lưu thay đổi"
                    : "Tạo câu hỏi"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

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

      {/* Share Settings Dialog */}
      <Dialog open={isShareModalOpen} onOpenChange={setIsShareModalOpen}>
        <DialogContent className="border-3 border-foreground bg-card p-6 shadow-[6px_6px_0px_hsl(var(--shadow-color))] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase flex items-center gap-2">
              <Globe className="h-5 w-5 text-primary" /> Cài đặt chia sẻ kho đề
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold text-muted-foreground">
              Tùy chọn cách thức chia sẻ bộ câu hỏi &ldquo;{library.name}&rdquo;
              cho người khác
            </DialogDescription>
          </DialogHeader>

          {/* Current Status Bar */}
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
            {/* Option 1: Công khai cho toàn bộ */}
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
                    <strong>Khám phá (/explore)</strong>. Bất kỳ ai vào web đều
                    có thể tìm kiếm, xem câu hỏi và tải về thư viện của họ.
                  </p>
                  <div className="pt-2">
                    <Button
                      type="button"
                      disabled={isUpdatingShare || isPublic}
                      onClick={() => handleUpdateSharing("PUBLIC")}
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

            {/* Option 2: Tạo mã để người khác lấy */}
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
                    Chỉ những ai có mã chia sẻ bí mật mới có thể nhập mã và lấy
                    đề về tài khoản.
                  </p>

                  {!isPublic && shareCode ? (
                    <div className="pt-3 space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 font-mono text-base font-black px-3 py-2 bg-background border-2 border-foreground rounded text-center tracking-widest text-primary">
                          {shareCode}
                        </div>
                        <Button
                          type="button"
                          onClick={() => handleCopyShareCode(shareCode)}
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
                        onClick={() => handleUpdateSharing("CODE")}
                        className="bg-sky-300 text-black hover:bg-sky-400 text-xs font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                      >
                        <KeyRound className="mr-1.5 h-3.5 w-3.5" /> Tạo mã chia
                        sẻ ngay
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Option 3: Chuyển về riêng tư nếu đang bật bất kỳ hình thức chia sẻ nào */}
            {(isPublic || shareCode) && (
              <div className="pt-2 border-t-2 border-foreground/10 flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isUpdatingShare}
                  onClick={() => handleUpdateSharing("PRIVATE")}
                  className="text-xs font-bold uppercase border-2 border-destructive text-destructive hover:bg-destructive/10"
                >
                  <Lock className="mr-1.5 h-3.5 w-3.5" /> Chuyển về riêng tư
                  (Tắt chia sẻ &amp; hủy mã)
                </Button>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsShareModalOpen(false)}
              className="border-2 border-foreground font-black uppercase text-xs"
            >
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Exam Dialog */}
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
    </div>
  );
}
