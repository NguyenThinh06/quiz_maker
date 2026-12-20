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
import { QuestionImageUploader } from "@/components/question/question-image-uploader";
import { ImageLightbox } from "@/components/ui/image-lightbox";
import { Label } from "@/components/ui/label";
import { QuestionType } from "@prisma/client";
import {
  extractBlankIds,
  formatBlankAnswerMap,
  formatTrueFalseMap,
  parseBlankAnswerMap,
  parseTrueFalseMap,
} from "@/lib/quiz/scoring";
import { MathText } from "@/components/math/math-text";
import { InlineBlankQuestion } from "@/components/question/inline-blank-question";
import { DragDropQuestion } from "@/components/question/drag-drop-question";
import { TsaBlankEditor } from "@/components/question/tsa-blank-editor";
import { toast } from "sonner";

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
  const [imageUrl, setImageUrl] = React.useState<string | null>(null);
  const [questionType, setQuestionType] = React.useState<QuestionType>(
    QuestionType.MULTIPLE_CHOICE,
  );
  const [pointsInput, setPointsInput] = React.useState<string>("1.0");
  const [isDistributingPoints, setIsDistributingPoints] =
    React.useState<boolean>(false);
  const [shortAnswerCorrect, setShortAnswerCorrect] =
    React.useState<string>("");
  const [blankAnswerMap, setBlankAnswerMap] = React.useState<string>("");
  const questionTextRef = React.useRef<HTMLTextAreaElement | null>(null);
  const [tfSubitems, setTfSubitems] = React.useState<
    Array<{ id: string; text: string; isTrue: boolean }>
  >([
    { id: "a", text: "", isTrue: true },
    { id: "b", text: "", isTrue: false },
    { id: "c", text: "", isTrue: true },
    { id: "d", text: "", isTrue: false },
  ]);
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

  const openCreateModal = () => {
    setEditingQuestion(null);
    setQuestionText("");
    setQuestionType(QuestionType.MULTIPLE_CHOICE);
    setPointsInput("1.0");
    setOptions([
      { id: "A", text: "" },
      { id: "B", text: "" },
      { id: "C", text: "" },
      { id: "D", text: "" },
    ]);
    setCorrectAnswer("A");
    setShortAnswerCorrect("");
    setBlankAnswerMap("");
    setTfSubitems([
      { id: "a", text: "", isTrue: true },
      { id: "b", text: "", isTrue: false },
      { id: "c", text: "", isTrue: true },
      { id: "d", text: "", isTrue: false },
    ]);
    setExplanation("");
    setImageUrl(null);
    setErrorMessage("");
    setIsOpenModal(true);
  };

  const openEditModal = (q: QuestionItem) => {
    setEditingQuestion(q);
    setQuestionText(q.text);
    setQuestionType(q.type);
    setPointsInput(String(q.points ?? 1.0));

    if (q.type === QuestionType.SHORT_ANSWER) {
      setShortAnswerCorrect(q.correctAnswer || "");
      setOptions([]);
    } else if (q.type === QuestionType.FILL_IN_BLANK) {
      setBlankAnswerMap(q.correctAnswer || "");
      setOptions([]);
    } else if (q.type === QuestionType.DRAG_AND_DROP) {
      const parsedOptions = Array.isArray(q.options)
        ? (q.options as QuestionOptionItem[])
        : [];
      setOptions(parsedOptions);
      setBlankAnswerMap(q.correctAnswer || "");
    } else if (q.type === QuestionType.TRUE_FALSE) {
      const tfMap = parseTrueFalseMap(q.correctAnswer || "");
      const parsedOpts = Array.isArray(q.options)
        ? (q.options as QuestionOptionItem[])
        : [];
      if (parsedOpts.length >= 2 && parsedOpts[0].id.length === 1) {
        // Multi-subitems (a, b, c, d)
        setTfSubitems(
          parsedOpts.map((opt) => ({
            id: opt.id.toLowerCase(),
            text: opt.text,
            isTrue: tfMap[opt.id.toLowerCase()] ?? true,
          })),
        );
      } else {
        // Fallback to standard 4 subitems
        setTfSubitems([
          {
            id: "a",
            text: parsedOpts[0]?.text || "",
            isTrue: tfMap["a"] ?? true,
          },
          {
            id: "b",
            text: parsedOpts[1]?.text || "",
            isTrue: tfMap["b"] ?? false,
          },
          {
            id: "c",
            text: parsedOpts[2]?.text || "",
            isTrue: tfMap["c"] ?? true,
          },
          {
            id: "d",
            text: parsedOpts[3]?.text || "",
            isTrue: tfMap["d"] ?? false,
          },
        ]);
      }
    } else {
      const parsedOptions = Array.isArray(q.options)
        ? (q.options as QuestionOptionItem[])
        : [];
      setOptions(parsedOptions);
      setCorrectAnswer(q.correctAnswer);
    }

    setExplanation(q.explanation || "");
    setImageUrl(q.imageUrl || null);
    setErrorMessage("");
    setIsOpenModal(true);
  };

  const handleTypeChange = (newType: QuestionType) => {
    setQuestionType(newType);
    if (newType === QuestionType.MULTIPLE_CHOICE) {
      if (options.length === 0) {
        setOptions([
          { id: "A", text: "" },
          { id: "B", text: "" },
          { id: "C", text: "" },
          { id: "D", text: "" },
        ]);
      }
      if (!correctAnswer) setCorrectAnswer("A");
    } else if (newType === QuestionType.FILL_IN_BLANK) {
      setOptions([]);
    } else if (newType === QuestionType.DRAG_AND_DROP) {
      if (options.length === 0) {
        setOptions([
          { id: "1", text: "" },
          { id: "2", text: "" },
          { id: "3", text: "" },
        ]);
      }
    } else if (newType === QuestionType.TRUE_FALSE) {
      if (tfSubitems.length === 0) {
        setTfSubitems([
          { id: "a", text: "", isTrue: true },
          { id: "b", text: "", isTrue: false },
          { id: "c", text: "", isTrue: true },
          { id: "d", text: "", isTrue: false },
        ]);
      }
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

    let finalOptions: QuestionOptionItem[] = [];
    let finalCorrectAnswer = "";

    if (questionType === QuestionType.SHORT_ANSWER) {
      if (!shortAnswerCorrect.trim()) {
        setErrorMessage("Vui lòng nhập đáp án đúng cho câu hỏi điền từ/số");
        return;
      }
      finalOptions = [];
      finalCorrectAnswer = shortAnswerCorrect.trim();
    } else if (questionType === QuestionType.FILL_IN_BLANK) {
      const blankIds = extractBlankIds(questionText);
      if (blankIds.length === 0) {
        setErrorMessage(
          "Vui lòng chèn ít nhất 1 ô trống dạng {{1}}, {{2}}... vào nội dung câu hỏi.",
        );
        return;
      }
      const map = parseBlankAnswerMap(blankAnswerMap);
      const missing = blankIds.find((id) => !map[id]?.trim());
      if (missing) {
        setErrorMessage(
          `Vui lòng nhập đáp án đúng cho ô trống {{${missing}}}.`,
        );
        return;
      }
      finalOptions = [];
      finalCorrectAnswer = formatBlankAnswerMap(map);
    } else if (questionType === QuestionType.DRAG_AND_DROP) {
      const blankIds = extractBlankIds(questionText);
      if (blankIds.length === 0) {
        setErrorMessage(
          "Vui lòng chèn ít nhất 1 ô trống dạng {{1}}, {{2}}... vào nội dung câu hỏi.",
        );
        return;
      }
      const cleanedOpts = options.map((opt) => ({
        id: opt.id.trim(),
        text: opt.text.trim(),
      }));
      if (cleanedOpts.some((opt) => !opt.text)) {
        setErrorMessage("Vui lòng nhập nội dung cho tất cả các thẻ kéo thả.");
        return;
      }
      if (cleanedOpts.length < blankIds.length) {
        setErrorMessage(
          "Số thẻ kéo thả phải lớn hơn hoặc bằng số ô trống trong câu.",
        );
        return;
      }
      const map = parseBlankAnswerMap(blankAnswerMap);
      const missing = blankIds.find((id) => !map[id]?.trim());
      if (missing) {
        setErrorMessage(`Vui lòng chọn thẻ đúng cho ô trống {{${missing}}}.`);
        return;
      }
      finalOptions = cleanedOpts;
      finalCorrectAnswer = formatBlankAnswerMap(map);
    } else if (questionType === QuestionType.TRUE_FALSE) {
      for (const sub of tfSubitems) {
        if (!sub.text.trim()) {
          setErrorMessage(
            `Nội dung nhận định ý (${sub.id.toUpperCase()}) không được để trống`,
          );
          return;
        }
      }
      finalOptions = tfSubitems.map((s) => ({
        id: s.id,
        text: s.text.trim(),
      }));
      finalCorrectAnswer = formatTrueFalseMap(
        tfSubitems.reduce(
          (acc, cur) => {
            acc[cur.id] = cur.isTrue;
            return acc;
          },
          {} as Record<string, boolean>,
        ),
      );
    } else {
      // MULTIPLE_CHOICE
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
      finalOptions = options;
      finalCorrectAnswer = correctAnswer;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    const parsedPoints = parseFloat(pointsInput);
    const finalPoints =
      !isNaN(parsedPoints) && parsedPoints >= 0.05
        ? Math.min(10.0, Math.round(parsedPoints * 100) / 100)
        : 1.0;

    const payload = {
      text: questionText,
      imageUrl: imageUrl || null,
      type: questionType,
      options: finalOptions,
      correctAnswer: finalCorrectAnswer,
      points: finalPoints,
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

        const { data, regradedAttemptsCount } = await res.json();
        setQuestions((prev) =>
          prev.map((q) => (q.id === editingQuestion.id ? data : q)),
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
              {questions.map((q, index) => {
                const opts = Array.isArray(q.options)
                  ? (q.options as QuestionOptionItem[])
                  : [];
                const tfMap =
                  q.type === QuestionType.TRUE_FALSE
                    ? parseTrueFalseMap(q.correctAnswer)
                    : {};

                return (
                  <Card
                    key={q.id}
                    className="border-3 border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))]"
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant="outline"
                            className="border-2 border-foreground font-black"
                          >
                            Câu {index + 1}
                          </Badge>
                          <Badge
                            className={`border-2 border-foreground font-bold ${
                              q.type === QuestionType.SHORT_ANSWER
                                ? "bg-amber-300 text-black"
                                : q.type === QuestionType.FILL_IN_BLANK
                                  ? "bg-orange-300 text-black"
                                  : q.type === QuestionType.DRAG_AND_DROP
                                    ? "bg-emerald-300 text-black"
                                    : q.type === QuestionType.TRUE_FALSE
                                      ? "bg-purple-300 text-black"
                                      : "bg-info text-black"
                            }`}
                          >
                            {q.type === QuestionType.SHORT_ANSWER
                              ? "Điền đáp án ngắn"
                              : q.type === QuestionType.FILL_IN_BLANK
                                ? "Điền ô trống"
                                : q.type === QuestionType.DRAG_AND_DROP
                                  ? "Kéo thả"
                                  : q.type === QuestionType.TRUE_FALSE
                                    ? "Đúng / Sai (4 ý chuẩn THPT)"
                                    : "Trắc nghiệm"}
                          </Badge>
                          <Badge
                            variant="outline"
                            className="border-2 border-foreground bg-primary/20 font-black text-foreground"
                          >
                            {q.points ?? 1.0} điểm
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

                      <CardTitle className="mt-3 text-base sm:text-lg font-bold normal-case leading-snug">
                        {q.type === QuestionType.FILL_IN_BLANK ? (
                          <InlineBlankQuestion
                            text={q.text}
                            mode="preview"
                            correctAnswer={q.correctAnswer}
                            className="text-base sm:text-lg"
                          />
                        ) : q.type === QuestionType.DRAG_AND_DROP ? (
                          <DragDropQuestion
                            text={q.text}
                            options={
                              Array.isArray(q.options)
                                ? (q.options as QuestionOptionItem[])
                                : []
                            }
                            mode="preview"
                            correctAnswer={q.correctAnswer}
                            className="text-base sm:text-lg"
                          />
                        ) : (
                          <MathText content={q.text} />
                        )}
                      </CardTitle>
                      {q.imageUrl && (
                        <div className="mt-3">
                          <ImageLightbox src={q.imageUrl} alt={q.text} />
                        </div>
                      )}
                    </CardHeader>

                    <CardContent className="pt-2">
                      {q.type === QuestionType.FILL_IN_BLANK ||
                      q.type === QuestionType.DRAG_AND_DROP ? (
                        <p className="text-[11px] font-semibold text-muted-foreground">
                          Chấm điểm theo từng ô trống đúng (chia đều tổng điểm
                          câu hỏi).
                        </p>
                      ) : q.type === QuestionType.SHORT_ANSWER ? (
                        <div className="rounded-lg border-2 border-foreground bg-primary/10 p-3.5 space-y-2">
                          <span className="text-xs font-black uppercase text-foreground/80 block">
                            Đáp án đúng chuẩn:
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            {q.correctAnswer.split("|").map((ans, i) => (
                              <Badge
                                key={i}
                                className="bg-primary text-black border-2 border-foreground font-mono font-bold text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                              >
                                <MathText content={ans.trim()} />
                              </Badge>
                            ))}
                          </div>
                          {q.correctAnswer.includes("|") && (
                            <p className="text-[11px] text-muted-foreground font-medium">
                              (Chấp nhận bất kỳ biến thể nào ở trên)
                            </p>
                          )}
                        </div>
                      ) : q.type === QuestionType.TRUE_FALSE ? (
                        <div className="space-y-2">
                          {opts.map((opt) => {
                            const isTrue = tfMap[opt.id.toLowerCase()] ?? false;
                            return (
                              <div
                                key={opt.id}
                                className="flex items-center justify-between gap-3 rounded-lg border-2 border-foreground bg-card p-3 font-medium shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                              >
                                <div className="flex items-center gap-2 flex-1">
                                  <span className="flex h-7 w-7 items-center justify-center rounded border border-foreground bg-foreground font-black text-background text-xs uppercase shrink-0">
                                    {opt.id}
                                  </span>
                                  <span className="text-sm font-semibold">
                                    <MathText content={opt.text} />
                                  </span>
                                </div>
                                <Badge
                                  className={`border-2 border-foreground font-black uppercase text-xs shrink-0 ${
                                    isTrue
                                      ? "bg-emerald-400 text-black"
                                      : "bg-rose-400 text-white"
                                  }`}
                                >
                                  {isTrue ? "Đúng" : "Sai"}
                                </Badge>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="grid gap-2 sm:grid-cols-2">
                          {opts.map((opt) => {
                            const isCorrect = opt.id === q.correctAnswer;
                            return (
                              <div
                                key={opt.id}
                                className={`flex items-center justify-between rounded border-2 border-foreground p-3 font-medium transition ${
                                  isCorrect
                                    ? "bg-success/20 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                                    : "bg-card hover:bg-muted"
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  <span className="flex h-7 w-7 items-center justify-center rounded border border-foreground bg-foreground text-xs font-black text-background shrink-0">
                                    {opt.id.toUpperCase()}
                                  </span>
                                  <span>
                                    <MathText content={opt.text} />
                                  </span>
                                </div>
                                {isCorrect && (
                                  <CheckCircle2 className="h-5 w-5 text-foreground shrink-0" />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {q.explanation && (
                        <div className="mt-4 flex items-start gap-2 rounded border-2 border-foreground bg-accent/20 p-3 text-sm text-foreground">
                          <HelpCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <div>
                            <strong className="block font-bold">
                              Giải thích:
                            </strong>
                            <div className="mt-0.5">
                              <MathText content={q.explanation} />
                            </div>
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
            onExamUpdated={() => fetchExams()}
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
                  Loại câu hỏi *
                </Label>
                <div className="mt-2 flex flex-wrap gap-2">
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
                    className="border-2 border-foreground font-bold text-xs sm:text-sm"
                  >
                    Trắc nghiệm (4 lựa chọn)
                  </Button>
                  <Button
                    type="button"
                    variant={
                      questionType === QuestionType.TRUE_FALSE
                        ? "default"
                        : "outline"
                    }
                    onClick={() => handleTypeChange(QuestionType.TRUE_FALSE)}
                    className="border-2 border-foreground font-bold text-xs sm:text-sm"
                  >
                    Đúng / Sai (4 ý chuẩn THPT)
                  </Button>
                  <Button
                    type="button"
                    variant={
                      questionType === QuestionType.SHORT_ANSWER
                        ? "default"
                        : "outline"
                    }
                    onClick={() => handleTypeChange(QuestionType.SHORT_ANSWER)}
                    className="border-2 border-foreground font-bold text-xs sm:text-sm"
                  >
                    Điền đáp án ngắn
                  </Button>
                  <Button
                    type="button"
                    variant={
                      questionType === QuestionType.FILL_IN_BLANK
                        ? "default"
                        : "outline"
                    }
                    onClick={() => handleTypeChange(QuestionType.FILL_IN_BLANK)}
                    className="border-2 border-foreground font-bold text-xs sm:text-sm"
                  >
                    Điền ô trống trong câu
                  </Button>
                  <Button
                    type="button"
                    variant={
                      questionType === QuestionType.DRAG_AND_DROP
                        ? "default"
                        : "outline"
                    }
                    onClick={() => handleTypeChange(QuestionType.DRAG_AND_DROP)}
                    className="border-2 border-foreground font-bold text-xs sm:text-sm"
                  >
                    Kéo thả
                  </Button>
                </div>
              </div>

              {/* Points per question */}
              <div className="rounded-lg border-2 border-foreground bg-muted/40 p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label className="text-xs font-black uppercase tracking-wider">
                    Điểm số của câu hỏi *
                  </Label>
                  <span className="text-[11px] font-bold text-primary bg-primary/20 px-2 py-0.5 border border-foreground rounded">
                    Barem chấm chuẩn THPT Quốc Gia
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {[0.25, 0.5, 1.0, 2.0, 2.5].map((preset) => {
                    const isSelected = parseFloat(pointsInput) === preset;
                    return (
                      <Button
                        key={preset}
                        type="button"
                        size="sm"
                        variant={isSelected ? "default" : "outline"}
                        onClick={() => setPointsInput(String(preset))}
                        className={`h-8 border-2 border-foreground font-black text-xs ${
                          isSelected ? "bg-primary text-black" : ""
                        }`}
                      >
                        {preset} điểm
                      </Button>
                    );
                  })}
                  <div className="flex items-center gap-1.5 ml-auto">
                    <Input
                      type="number"
                      step="0.05"
                      min="0.05"
                      max="10"
                      value={pointsInput}
                      onChange={(e) => setPointsInput(e.target.value)}
                      onBlur={() => {
                        const val = parseFloat(pointsInput);
                        if (isNaN(val) || val < 0.05) {
                          setPointsInput("1.0");
                        } else if (val > 10.0) {
                          setPointsInput("10.0");
                        }
                      }}
                      className="h-8 w-24 border-2 border-foreground text-xs font-black bg-background text-center"
                      placeholder="0.25 - 10"
                    />
                    <span className="text-xs font-bold text-foreground">
                      điểm
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground font-medium">
                  {questionType === QuestionType.TRUE_FALSE
                    ? "💡 Barem Đúng/Sai 4 ý BGD&ĐT: 1 ý đúng = 10% điểm (0.1đ), 2 ý = 25% (0.25đ), 3 ý = 50% (0.5đ), 4 ý = 100% điểm câu."
                    : questionType === QuestionType.SHORT_ANSWER
                      ? "💡 Điền đáp án: Thí sinh điền đúng chính xác sẽ nhận trọn vẹn điểm câu (hỗ trợ nhiều biến thể cách nhau bằng '|')."
                      : questionType === QuestionType.FILL_IN_BLANK
                        ? "💡 Điền ô trống (TSA): Chèn {{1}}, {{2}}... vào câu hỏi. Điểm được chia đều theo số ô điền đúng."
                        : questionType === QuestionType.DRAG_AND_DROP
                          ? "💡 Kéo thả (TSA): Chèn {{1}}, {{2}}... vào câu hỏi và tạo ngân hàng thẻ (có thể thêm thẻ nhiễu). Điểm được chia đều theo số ô đúng."
                          : "💡 Trắc nghiệm 4 lựa chọn: Chọn đáp án đúng duy nhất nhận trọn vẹn điểm câu."}
                </p>
              </div>

              {/* Question Text */}
              <div>
                <Label className="text-xs font-bold uppercase tracking-wider">
                  Nội dung câu hỏi *
                </Label>
                <Textarea
                  ref={questionTextRef}
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder="Nhập nội dung câu hỏi..."
                  className="mt-1 border-2 border-foreground font-medium"
                  rows={3}
                  required
                />
                {questionText.includes("$") && (
                  <div className="mt-2 p-2.5 rounded border border-foreground/30 bg-muted/40 text-sm">
                    <span className="text-[11px] font-bold text-muted-foreground uppercase block mb-1">
                      Xem trước công thức câu hỏi:
                    </span>
                    <MathText content={questionText} />
                  </div>
                )}
              </div>

              {/* Question Image */}
              <div>
                <QuestionImageUploader
                  imageUrl={imageUrl}
                  onImageChange={setImageUrl}
                  disabled={isSubmitting}
                />
              </div>

              {/* Dynamic Answer Section based on Question Type */}
              {questionType === QuestionType.FILL_IN_BLANK ||
              questionType === QuestionType.DRAG_AND_DROP ? (
                <TsaBlankEditor
                  type={questionType}
                  questionText={questionText}
                  options={options}
                  correctAnswer={blankAnswerMap}
                  onOptionsChange={setOptions}
                  onCorrectAnswerChange={setBlankAnswerMap}
                  onInsertPlaceholder={(placeholder) => {
                    const el = questionTextRef.current;
                    if (!el) {
                      setQuestionText((prev) =>
                        prev ? `${prev} ${placeholder}` : placeholder,
                      );
                      return;
                    }
                    const start = el.selectionStart ?? questionText.length;
                    const end = el.selectionEnd ?? questionText.length;
                    const nextText =
                      questionText.slice(0, start) +
                      placeholder +
                      questionText.slice(end);
                    setQuestionText(nextText);
                    requestAnimationFrame(() => {
                      el.focus();
                      const pos = start + placeholder.length;
                      el.setSelectionRange(pos, pos);
                    });
                  }}
                />
              ) : questionType === QuestionType.SHORT_ANSWER ? (
                <div className="space-y-2 rounded-lg border-2 border-foreground bg-primary/10 p-3.5">
                  <Label className="text-xs font-black uppercase tracking-wider text-foreground">
                    Đáp án đúng (chuỗi văn bản hoặc số) *
                  </Label>
                  <Input
                    value={shortAnswerCorrect}
                    onChange={(e) => setShortAnswerCorrect(e.target.value)}
                    placeholder="Ví dụ: Hà Nội hoặc 3.14 hoặc 12|mười hai"
                    className="border-2 border-foreground bg-background font-bold text-sm"
                    required
                  />
                  <p className="text-[11px] text-muted-foreground font-medium">
                    * Hệ thống không phân biệt chữ hoa/chữ thường khi chấm. Nếu
                    có nhiều cách viết đúng khác nhau, ngăn cách bằng dấu gạch
                    đứng (<code>|</code>), ví dụ: <code>10|mười</code> hoặc{" "}
                    <code>3.14|3,14|pi</code>.
                  </p>
                </div>
              ) : questionType === QuestionType.TRUE_FALSE ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-bold uppercase tracking-wider">
                      4 Nhận định &amp; Đáp án Đúng / Sai tương ứng *
                    </Label>
                    <span className="text-[11px] font-bold text-muted-foreground">
                      4 ý (a, b, c, d)
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-muted-foreground">
                    Nhập nội dung 4 mệnh đề và bấm chọn <strong>ĐÚNG</strong>{" "}
                    hoặc <strong>SAI</strong> cho từng ý:
                  </p>
                  <div className="space-y-2.5">
                    {tfSubitems.map((sub, idx) => (
                      <div
                        key={sub.id}
                        className="p-3 rounded-lg border-2 border-foreground bg-card shadow-[2px_2px_0px_hsl(var(--shadow-color))] flex flex-col sm:flex-row sm:items-center gap-2.5"
                      >
                        <div className="flex items-center gap-2 flex-1">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-foreground bg-foreground font-black text-background text-xs uppercase">
                            {sub.id}
                          </span>
                          <Input
                            value={sub.text}
                            onChange={(e) => {
                              const val = e.target.value;
                              setTfSubitems((prev) =>
                                prev.map((s, i) =>
                                  i === idx ? { ...s, text: val } : s,
                                ),
                              );
                            }}
                            placeholder={`Nội dung nhận định ý ${sub.id.toUpperCase()}...`}
                            className="flex-1 border-2 border-foreground font-medium text-xs sm:text-sm"
                            required
                          />
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() =>
                              setTfSubitems((prev) =>
                                prev.map((s, i) =>
                                  i === idx ? { ...s, isTrue: true } : s,
                                ),
                              )
                            }
                            className={`h-8 border-2 border-foreground font-black text-xs uppercase transition-all ${
                              sub.isTrue
                                ? "bg-emerald-400 text-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                                : "bg-muted text-foreground hover:bg-emerald-200"
                            }`}
                          >
                            <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Đúng
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() =>
                              setTfSubitems((prev) =>
                                prev.map((s, i) =>
                                  i === idx ? { ...s, isTrue: false } : s,
                                ),
                              )
                            }
                            className={`h-8 border-2 border-foreground font-black text-xs uppercase transition-all ${
                              !sub.isTrue
                                ? "bg-rose-400 text-white shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                                : "bg-muted text-foreground hover:bg-rose-200"
                            }`}
                          >
                            <XCircle className="mr-1 h-3.5 w-3.5" /> Sai
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-bold uppercase tracking-wider">
                      Các lựa chọn &amp; Đáp án đúng *
                    </Label>
                    {options.length < 6 && (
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
                </div>
              )}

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
                {explanation.includes("$") && (
                  <div className="mt-2 p-2.5 rounded border border-foreground/30 bg-muted/40 text-sm">
                    <span className="text-[11px] font-bold text-muted-foreground uppercase block mb-1">
                      Xem trước công thức giải thích:
                    </span>
                    <MathText content={explanation} />
                  </div>
                )}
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
