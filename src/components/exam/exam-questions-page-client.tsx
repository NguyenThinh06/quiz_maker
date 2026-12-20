"use client";

import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Settings,
  Save,
  Edit3,
  Check,
  CheckCircle2,
  FileQuestion,
  Loader2,
  Search,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import {
  extractBlankIds,
  formatBlankAnswerMap,
  formatTrueFalseMap,
  parseBlankAnswerMap,
  parseTrueFalseMap,
} from "@/lib/quiz/scoring";
const EditExamDialog = dynamic(
  () =>
    import("@/components/exam/edit-exam-dialog").then(
      (mod) => mod.EditExamDialog,
    ),
  { ssr: false },
);
import { QuestionImageUploader } from "@/components/question/question-image-uploader";
import { InlineBlankQuestion } from "@/components/question/inline-blank-question";
import { DragDropQuestion } from "@/components/question/drag-drop-question";
import { TsaBlankEditor } from "@/components/question/tsa-blank-editor";
import { ImageLightbox } from "@/components/ui/image-lightbox";
import { MathText } from "@/components/math/math-text";
import { toast } from "sonner";

interface QuestionOption {
  id: string;
  text: string;
}

interface QuestionData {
  id: string;
  libraryId: string;
  text: string;
  imageUrl?: string | null;
  type: QuestionType;
  options: QuestionOption[] | unknown;
  correctAnswer: string;
  explanation: string | null;
  points?: number;
  orderIndex: number;
}

interface ExamPageData {
  id: string;
  shareCode: string;
  title: string;
  description: string | null;
  questionCount: number;
  questionIds: string[] | unknown;
  timeLimitMinutes: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showResultsMode: string;
  maxAttempts: number | null;
  accessCode: string | null;
  showRanking: boolean;
  allowRetake: boolean;
  isActive: boolean;
  library: {
    id: string;
    name: string;
    topic: string | null;
    questions: QuestionData[];
  };
}

interface ExamQuestionsPageClientProps {
  initialExam: ExamPageData;
}

export function ExamQuestionsPageClient({
  initialExam,
}: ExamQuestionsPageClientProps) {
  const router = useRouter();
  const [exam, setExam] = React.useState<ExamPageData>(initialExam);
  const [selectedQuestionIds, setSelectedQuestionIds] = React.useState<
    string[]
  >(
    Array.isArray(initialExam.questionIds)
      ? (initialExam.questionIds as string[])
      : initialExam.library.questions.map((q) => q.id),
  );
  const [isSaving, setIsSaving] = React.useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState<string>("all");

  // Sub-dialog state for editing a single question
  const [editingQuestion, setEditingQuestion] =
    React.useState<QuestionData | null>(null);
  const [isQuestionModalOpen, setIsQuestionModalOpen] = React.useState(false);
  const [qText, setQText] = React.useState("");
  const [qType, setQType] = React.useState<QuestionType>(
    QuestionType.MULTIPLE_CHOICE,
  );
  const [qPointsInput, setQPointsInput] = React.useState<string>("1.0");
  const [isDistributingExamPoints, setIsDistributingExamPoints] =
    React.useState<boolean>(false);
  const [qShortAnswer, setQShortAnswer] = React.useState("");
  const [qBlankAnswerMap, setQBlankAnswerMap] = React.useState("");
  const qTextRef = React.useRef<HTMLTextAreaElement | null>(null);
  const [qOptions, setQOptions] = React.useState<QuestionOption[]>([
    { id: "A", text: "" },
    { id: "B", text: "" },
    { id: "C", text: "" },
    { id: "D", text: "" },
  ]);
  const [qTfSubitems, setQTfSubitems] = React.useState<
    Array<{ id: string; text: string; isTrue: boolean }>
  >([
    { id: "a", text: "", isTrue: true },
    { id: "b", text: "", isTrue: false },
    { id: "c", text: "", isTrue: true },
    { id: "d", text: "", isTrue: false },
  ]);
  const [qCorrectAnswer, setQCorrectAnswer] = React.useState("A");
  const [qImageUrl, setQImageUrl] = React.useState<string | null>(null);
  const [qExplanation, setQExplanation] = React.useState("");
  const [isSavingQuestion, setIsSavingQuestion] = React.useState(false);
  const [questionError, setQuestionError] = React.useState("");

  // Filtered questions
  const filteredQuestions = React.useMemo(() => {
    return exam.library.questions.filter((q) => {
      const matchSearch =
        !search.trim() ||
        q.text.toLowerCase().includes(search.toLowerCase()) ||
        q.correctAnswer.toLowerCase().includes(search.toLowerCase());
      const matchType = typeFilter === "all" || q.type === typeFilter;
      return matchSearch && matchType;
    });
  }, [exam.library.questions, search, typeFilter]);

  // Toggle selection
  const handleToggleQuestion = (id: string) => {
    setSelectedQuestionIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const handleSelectAll = () => {
    setSelectedQuestionIds(exam.library.questions.map((q) => q.id));
  };

  const handleDeselectAll = () => {
    setSelectedQuestionIds([]);
  };

  // Open modal to edit question
  const handleOpenEditQuestion = (q: QuestionData) => {
    setEditingQuestion(q);
    setQText(q.text);
    setQImageUrl(q.imageUrl || null);
    setQType(q.type);
    setQPointsInput(String(q.points ?? 1.0));
    setQExplanation(q.explanation || "");
    setQuestionError("");

    if (q.type === QuestionType.SHORT_ANSWER) {
      setQShortAnswer(q.correctAnswer || "");
      setQOptions([]);
    } else if (q.type === QuestionType.FILL_IN_BLANK) {
      setQBlankAnswerMap(q.correctAnswer || "");
      setQOptions([]);
    } else if (q.type === QuestionType.DRAG_AND_DROP) {
      const parsedOptions = Array.isArray(q.options)
        ? (q.options as QuestionOption[])
        : [];
      setQOptions(parsedOptions);
      setQBlankAnswerMap(q.correctAnswer || "");
    } else if (q.type === QuestionType.TRUE_FALSE) {
      const tfMap = parseTrueFalseMap(q.correctAnswer || "");
      const parsedOpts = Array.isArray(q.options)
        ? (q.options as QuestionOption[])
        : [];
      if (parsedOpts.length >= 2) {
        setQTfSubitems(
          parsedOpts.map((opt) => ({
            id: opt.id.toLowerCase(),
            text: opt.text,
            isTrue: tfMap[opt.id.toLowerCase()] ?? true,
          })),
        );
      } else {
        setQTfSubitems([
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
        ? (q.options as QuestionOption[])
        : [
            { id: "A", text: "" },
            { id: "B", text: "" },
            { id: "C", text: "" },
            { id: "D", text: "" },
          ];
      setQOptions(parsedOptions);
      setQCorrectAnswer(q.correctAnswer || "A");
    }

    setIsQuestionModalOpen(true);
  };

  // Save single question
  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion) return;

    if (!qText.trim()) {
      setQuestionError("Nội dung câu hỏi không được để trống.");
      return;
    }

    let payloadCorrectAnswer = qCorrectAnswer;
    let payloadOptions: unknown = qOptions;

    if (qType === QuestionType.SHORT_ANSWER) {
      if (!qShortAnswer.trim()) {
        setQuestionError("Vui lòng điền đáp án chuẩn.");
        return;
      }
      payloadCorrectAnswer = qShortAnswer.trim();
      payloadOptions = [];
    } else if (qType === QuestionType.FILL_IN_BLANK) {
      const blankIds = extractBlankIds(qText);
      if (blankIds.length === 0) {
        setQuestionError(
          "Vui lòng chèn ít nhất 1 ô trống dạng {{1}}, {{2}}... vào nội dung câu hỏi.",
        );
        return;
      }
      const map = parseBlankAnswerMap(qBlankAnswerMap);
      const missing = blankIds.find((id) => !map[id]?.trim());
      if (missing) {
        setQuestionError(
          `Vui lòng nhập đáp án đúng cho ô trống {{${missing}}}.`,
        );
        return;
      }
      payloadCorrectAnswer = formatBlankAnswerMap(map);
      payloadOptions = [];
    } else if (qType === QuestionType.DRAG_AND_DROP) {
      const blankIds = extractBlankIds(qText);
      if (blankIds.length === 0) {
        setQuestionError(
          "Vui lòng chèn ít nhất 1 ô trống dạng {{1}}, {{2}}... vào nội dung câu hỏi.",
        );
        return;
      }
      const cleanedOpts = qOptions.map((opt) => ({
        id: opt.id.trim(),
        text: opt.text.trim(),
      }));
      if (cleanedOpts.some((opt) => !opt.text)) {
        setQuestionError("Vui lòng nhập nội dung cho tất cả các thẻ kéo thả.");
        return;
      }
      if (cleanedOpts.length < blankIds.length) {
        setQuestionError(
          "Số thẻ kéo thả phải lớn hơn hoặc bằng số ô trống trong câu.",
        );
        return;
      }
      const map = parseBlankAnswerMap(qBlankAnswerMap);
      const missing = blankIds.find((id) => !map[id]?.trim());
      if (missing) {
        setQuestionError(`Vui lòng chọn thẻ đúng cho ô trống {{${missing}}}.`);
        return;
      }
      payloadCorrectAnswer = formatBlankAnswerMap(map);
      payloadOptions = cleanedOpts;
    } else if (qType === QuestionType.TRUE_FALSE) {
      const hasEmptyText = qTfSubitems.some((item) => !item.text.trim());
      if (hasEmptyText) {
        setQuestionError("Vui lòng nhập nội dung cho tất cả các ý Đúng/Sai.");
        return;
      }
      payloadOptions = qTfSubitems.map((item) => ({
        id: item.id.toUpperCase(),
        text: item.text.trim(),
      }));
      const tfMap: Record<string, boolean> = {};
      qTfSubitems.forEach((item) => {
        tfMap[item.id.toLowerCase()] = item.isTrue;
      });
      payloadCorrectAnswer = formatTrueFalseMap(tfMap);
    } else {
      const hasEmptyOption = qOptions.some((opt) => !opt.text.trim());
      if (hasEmptyOption) {
        setQuestionError("Vui lòng điền đầy đủ nội dung cho các lựa chọn.");
        return;
      }
      payloadOptions = qOptions.map((opt) => ({
        id: opt.id,
        text: opt.text.trim(),
      }));
    }

    setIsSavingQuestion(true);
    setQuestionError("");

    const parsedPoints = parseFloat(qPointsInput);
    const finalPoints =
      !isNaN(parsedPoints) && parsedPoints >= 0.05
        ? Math.min(10.0, Math.round(parsedPoints * 100) / 100)
        : 1.0;

    try {
      const res = await fetch(`/api/questions/${editingQuestion.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: qText.trim(),
          imageUrl: qImageUrl || null,
          type: qType,
          options: payloadOptions,
          correctAnswer: payloadCorrectAnswer,
          explanation: qExplanation.trim() || null,
          points: finalPoints,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Không thể cập nhật câu hỏi.");
      }

      const updatedQuestion: QuestionData = json.data;

      // Update local state in exam
      setExam((prev) => ({
        ...prev,
        library: {
          ...prev.library,
          questions: prev.library.questions.map((q) =>
            q.id === updatedQuestion.id ? updatedQuestion : q,
          ),
        },
      }));

      const regradedCount =
        typeof json.regradedAttemptsCount === "number"
          ? json.regradedAttemptsCount
          : 0;
      toast.success(
        regradedCount > 0
          ? `Đã cập nhật câu hỏi và chấm lại điểm cho ${regradedCount} bài làm!`
          : "Đã cập nhật câu hỏi thành công!",
      );
      setIsQuestionModalOpen(false);
      setEditingQuestion(null);
    } catch (err: unknown) {
      setQuestionError(
        err instanceof Error ? err.message : "Đã có lỗi xảy ra khi cập nhật.",
      );
    } finally {
      setIsSavingQuestion(false);
    }
  };

  // Save selected questions to Exam
  const handleSaveExamQuestions = async () => {
    if (selectedQuestionIds.length === 0) {
      toast.error("Bài kiểm tra phải có ít nhất 1 câu hỏi được chọn.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch(`/api/exams/${exam.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionIds: selectedQuestionIds,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Không thể lưu câu hỏi bài kiểm tra.");
      }

      toast.success(
        `Đã lưu bài kiểm tra với ${selectedQuestionIds.length} câu hỏi!`,
      );
      setExam((prev) => ({
        ...prev,
        questionCount: selectedQuestionIds.length,
        questionIds: selectedQuestionIds,
      }));
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Đã có lỗi xảy ra khi lưu.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const totalSelectedPoints = React.useMemo(() => {
    const selectedSet = new Set(selectedQuestionIds);
    const sum = exam.library.questions
      .filter((q) => selectedSet.has(q.id))
      .reduce((acc, q) => acc + (q.points ?? 1.0), 0);
    return Math.round(sum * 100) / 100;
  }, [exam.library.questions, selectedQuestionIds]);

  const handleDistributeEvenlyInExam = async () => {
    if (selectedQuestionIds.length === 0) return;
    const pointsPerQ =
      Math.round((10 / selectedQuestionIds.length) * 100) / 100;
    const safePoints = Math.max(0.05, Math.min(10.0, pointsPerQ));

    if (
      !confirm(
        `Bạn có chắc chắn muốn chia đều 10 điểm cho ${selectedQuestionIds.length} câu hỏi đã chọn? Mỗi câu sẽ nhận ${safePoints} điểm.`,
      )
    ) {
      return;
    }

    setIsDistributingExamPoints(true);
    try {
      await Promise.all(
        selectedQuestionIds.map((id) =>
          fetch(`/api/questions/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ points: safePoints }),
          }),
        ),
      );

      setExam((prev) => ({
        ...prev,
        library: {
          ...prev.library,
          questions: prev.library.questions.map((q) =>
            selectedQuestionIds.includes(q.id)
              ? { ...q, points: safePoints }
              : q,
          ),
        },
      }));

      toast.success(
        `Đã chia đều 10 điểm cho ${selectedQuestionIds.length} câu hỏi đã chọn (Mỗi câu = ${safePoints} điểm)!`,
      );
    } catch {
      toast.error("Không thể chia đều điểm số.");
    } finally {
      setIsDistributingExamPoints(false);
    }
  };

  return (
    <div className="mx-auto min-h-screen max-w-6xl px-4 sm:px-8 py-8 space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b-3 border-foreground pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent"
            >
              <Link href="/dashboard">
                <ArrowLeft className="mr-1.5 h-4 w-4" /> Về Dashboard
              </Link>
            </Button>
            <Badge
              variant="outline"
              className="font-mono font-black text-xs border-2 border-foreground bg-muted"
            >
              Mã đề: #{exam.shareCode}
            </Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-foreground pt-1">
            {exam.title}
          </h1>
          <div className="flex items-center gap-2 flex-wrap pt-0.5">
            <span className="text-xs sm:text-sm font-semibold text-muted-foreground">
              Thư viện gốc: <strong>{exam.library.name}</strong> • Đang chọn:{" "}
              <strong className="text-primary font-black">
                {selectedQuestionIds.length}
              </strong>{" "}
              / {exam.library.questions.length} câu hỏi
            </span>
            <span className="rounded-md border-2 border-foreground bg-primary/20 px-2 py-0.5 text-xs font-black text-foreground">
              Tổng: {totalSelectedPoints} đ
            </span>
            {totalSelectedPoints === 10 ? (
              <span className="text-success font-black text-xs">
                ✓ Chuẩn thang 10
              </span>
            ) : (
              <span className="text-muted-foreground text-[11px] font-medium">
                (Tự động quy về Thang 10 khi thi)
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {selectedQuestionIds.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isDistributingExamPoints}
              onClick={handleDistributeEvenlyInExam}
              className="border-2 border-foreground font-black text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-primary/20 cursor-pointer"
              title={`Chia đều 10 điểm cho ${selectedQuestionIds.length} câu hỏi đã chọn`}
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5 text-primary" />
              {isDistributingExamPoints
                ? "Đang chia..."
                : `⚡ Chia đều 10đ (${(10 / selectedQuestionIds.length).toFixed(2)}đ/câu)`}
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => setIsSettingsOpen(true)}
            className="border-2 border-foreground font-black uppercase text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent"
          >
            <Settings className="mr-1.5 h-4 w-4 text-primary" /> Cài đặt bài thi
          </Button>

          <Button
            type="button"
            disabled={isSaving || selectedQuestionIds.length === 0}
            onClick={handleSaveExamQuestions}
            className="bg-primary text-black font-black uppercase text-xs border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
          >
            {isSaving ? (
              <>
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Đang lưu...
              </>
            ) : (
              <>
                <Save className="mr-1.5 h-4 w-4" /> Lưu thay đổi đề thi
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Toolbar & Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-xl border-3 border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm kiếm câu hỏi theo nội dung, đáp án..."
              className="pl-9 border-2 border-foreground text-xs font-bold h-9"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-9 px-2 rounded border-2 border-foreground bg-background text-xs font-bold"
            >
              <option value="all">Tất cả loại câu</option>
              <option value="MULTIPLE_CHOICE">Trắc nghiệm</option>
              <option value="TRUE_FALSE">Đúng / Sai</option>
              <option value="SHORT_ANSWER">Điền đáp án</option>
              <option value="FILL_IN_BLANK">Điền ô trống</option>
              <option value="DRAG_AND_DROP">Kéo thả</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleSelectAll}
            className="h-9 border-2 border-foreground text-xs font-bold"
          >
            Chọn tất cả ({exam.library.questions.length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleDeselectAll}
            className="h-9 border-2 border-foreground text-xs font-bold"
          >
            Bỏ chọn hết
          </Button>
        </div>
      </div>

      {/* Questions List */}
      <div className="space-y-4">
        {filteredQuestions.length === 0 ? (
          <div className="p-12 text-center rounded-xl border-3 border-dashed border-foreground/40 bg-card">
            <FileQuestion className="mx-auto h-12 w-12 text-muted-foreground mb-3" />
            <h3 className="text-base font-black uppercase text-foreground">
              Không tìm thấy câu hỏi nào
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              Thử xóa từ khóa tìm kiếm hoặc chọn bộ lọc khác.
            </p>
          </div>
        ) : (
          filteredQuestions.map((q, idx) => {
            const isSelected = selectedQuestionIds.includes(q.id);
            const points = q.points ?? 1.0;

            return (
              <div
                key={q.id}
                className={`p-5 rounded-xl border-3 transition-all ${
                  isSelected
                    ? "border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))]"
                    : "border-foreground/30 bg-muted/20 opacity-70"
                }`}
              >
                {/* Header row */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleQuestion(q.id)}
                        className="h-5 w-5 rounded border-2 border-foreground accent-primary cursor-pointer"
                      />
                      <span className="font-mono font-black text-xs uppercase px-2 py-0.5 border-2 border-foreground bg-primary/20">
                        #{idx + 1}
                      </span>
                    </label>

                    <Badge
                      variant="outline"
                      className="border-2 border-foreground font-bold text-xs"
                    >
                      {q.type === QuestionType.SHORT_ANSWER
                        ? "Điền đáp án"
                        : q.type === QuestionType.FILL_IN_BLANK
                          ? "Điền ô trống"
                          : q.type === QuestionType.DRAG_AND_DROP
                            ? "Kéo thả"
                            : q.type === QuestionType.TRUE_FALSE
                              ? "Đúng / Sai"
                              : "Trắc nghiệm"}
                    </Badge>

                    <Badge className="bg-primary text-black border-2 border-foreground font-black text-xs shadow-[1px_1px_0px_hsl(var(--shadow-color))]">
                      {points} điểm
                    </Badge>

                    {isSelected && (
                      <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <Check className="h-3.5 w-3.5" /> Có trong đề thi
                      </span>
                    )}
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleOpenEditQuestion(q)}
                    className="bg-primary text-black font-black uppercase text-xs border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
                  >
                    <Edit3 className="mr-1 h-3.5 w-3.5" /> Sửa câu hỏi
                  </Button>
                </div>

                {/* Question Text */}
                <div
                  onClick={() => handleOpenEditQuestion(q)}
                  className="text-sm sm:text-base font-bold text-foreground mb-3 cursor-pointer hover:text-primary transition-colors"
                  title="Bấm để chỉnh sửa câu hỏi này"
                >
                  {q.type === QuestionType.FILL_IN_BLANK ? (
                    <InlineBlankQuestion
                      text={q.text}
                      mode="preview"
                      correctAnswer={q.correctAnswer}
                      className="text-sm sm:text-base"
                    />
                  ) : q.type === QuestionType.DRAG_AND_DROP ? (
                    <DragDropQuestion
                      text={q.text}
                      options={
                        Array.isArray(q.options)
                          ? (q.options as QuestionOption[])
                          : []
                      }
                      mode="preview"
                      correctAnswer={q.correctAnswer}
                      className="text-sm sm:text-base"
                    />
                  ) : (
                    <MathText content={q.text} />
                  )}
                </div>

                {q.imageUrl && (
                  <div className="mb-3">
                    <ImageLightbox src={q.imageUrl} alt={q.text} />
                  </div>
                )}

                {/* Options / Answer Preview */}
                {q.type === QuestionType.FILL_IN_BLANK ||
                q.type === QuestionType.DRAG_AND_DROP ? null : q.type ===
                  QuestionType.SHORT_ANSWER ? (
                  <div className="p-2.5 rounded-lg border-2 border-emerald-500/40 bg-emerald-500/10 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    Đáp án chuẩn:{" "}
                    <strong>
                      <MathText content={q.correctAnswer} />
                    </strong>
                  </div>
                ) : q.type === QuestionType.TRUE_FALSE ? (
                  <div className="space-y-1.5 p-3 rounded-lg border-2 border-foreground/20 bg-muted/30">
                    <div className="text-xs font-black uppercase text-muted-foreground mb-1">
                      Các mệnh đề (Đúng / Sai):
                    </div>
                    {Array.isArray(q.options) &&
                      (q.options as QuestionOption[]).map((opt) => {
                        const tfMap = parseTrueFalseMap(q.correctAnswer || "");
                        const isTrue = tfMap[opt.id.toLowerCase()] ?? true;
                        return (
                          <div
                            key={opt.id}
                            className="flex items-center justify-between gap-2 text-xs font-medium"
                          >
                            <span>
                              <strong>{opt.id}.</strong>{" "}
                              <MathText content={opt.text} />
                            </span>
                            <Badge
                              className={`text-[10px] font-black border ${
                                isTrue
                                  ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500"
                                  : "bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-500"
                              }`}
                            >
                              {isTrue ? "ĐÚNG" : "SAI"}
                            </Badge>
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {Array.isArray(q.options) &&
                      (q.options as QuestionOption[]).map((opt) => {
                        const isCorrect = opt.id === q.correctAnswer;
                        return (
                          <div
                            key={opt.id}
                            className={`p-2 rounded border-2 font-medium flex items-center gap-2 ${
                              isCorrect
                                ? "border-emerald-500 bg-emerald-500/15 text-foreground font-bold"
                                : "border-foreground/20 bg-muted/20 text-foreground/80"
                            }`}
                          >
                            <span
                              className={`h-5 w-5 rounded flex items-center justify-center font-black text-[10px] shrink-0 border ${
                                isCorrect
                                  ? "bg-emerald-500 text-white border-emerald-600"
                                  : "bg-muted border-foreground/40 text-foreground"
                              }`}
                            >
                              {opt.id}
                            </span>
                            <span className="truncate">
                              <MathText content={opt.text} />
                            </span>
                            {isCorrect && (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 ml-auto shrink-0" />
                            )}
                          </div>
                        );
                      })}
                  </div>
                )}

                {/* Explanation */}
                {q.explanation && (
                  <div className="mt-3 p-2.5 rounded border border-foreground/20 bg-muted/40 text-xs italic text-muted-foreground">
                    <strong className="not-italic font-bold text-foreground">
                      💡 Lời giải / Giải thích:
                    </strong>{" "}
                    <MathText content={q.explanation} />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Floating Bottom Bar when there are unsaved changes */}
      <div className="sticky bottom-4 z-30 flex items-center justify-between gap-4 p-4 rounded-xl border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))]">
        <span className="text-xs sm:text-sm font-black uppercase text-foreground">
          Đang chọn: {selectedQuestionIds.length} /{" "}
          {exam.library.questions.length} câu hỏi
        </span>
        <Button
          type="button"
          disabled={isSaving || selectedQuestionIds.length === 0}
          onClick={handleSaveExamQuestions}
          className="bg-primary text-black font-black uppercase text-xs sm:text-sm border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
        >
          {isSaving ? (
            <>
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Đang lưu...
            </>
          ) : (
            <>
              <Save className="mr-1.5 h-4 w-4" /> Lưu thay đổi bài kiểm tra
            </>
          )}
        </Button>
      </div>

      {/* EDIT SETTINGS DIALOG (Tab 1, Lazy-loaded) */}
      {isSettingsOpen && (
        <EditExamDialog
          open={isSettingsOpen}
          onOpenChange={setIsSettingsOpen}
          examId={exam.id}
          onExamUpdated={() => {
            router.refresh();
          }}
        />
      )}

      {/* SUB-MODAL: CHỈNH SỬA CÂU HỎI */}
      <Dialog open={isQuestionModalOpen} onOpenChange={setIsQuestionModalOpen}>
        <DialogContent className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-black uppercase tracking-tight flex items-center gap-2">
              <Edit3 className="h-5 w-5 text-primary" />
              Chỉnh sửa câu hỏi
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold text-muted-foreground">
              Thay đổi nội dung, phương án đáp án, điểm số và lời giải.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveQuestion} className="space-y-4 py-2">
            {questionError && (
              <div className="p-3 rounded border-2 border-destructive bg-destructive/15 text-xs font-bold text-destructive">
                {questionError}
              </div>
            )}

            {/* Loại câu & Điểm */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-black uppercase">
                  Loại câu hỏi
                </Label>
                <select
                  value={qType}
                  onChange={(e) => {
                    const nextType = e.target.value as QuestionType;
                    setQType(nextType);
                    if (
                      nextType === QuestionType.DRAG_AND_DROP &&
                      qOptions.length === 0
                    ) {
                      setQOptions([
                        { id: "1", text: "" },
                        { id: "2", text: "" },
                        { id: "3", text: "" },
                      ]);
                    }
                  }}
                  className="w-full h-9 rounded border-2 border-foreground bg-background px-3 font-bold text-xs"
                >
                  <option value={QuestionType.MULTIPLE_CHOICE}>
                    Trắc nghiệm (4 lựa chọn)
                  </option>
                  <option value={QuestionType.TRUE_FALSE}>
                    Đúng / Sai (4 ý nhỏ)
                  </option>
                  <option value={QuestionType.SHORT_ANSWER}>
                    Điền đáp án ngắn
                  </option>
                  <option value={QuestionType.FILL_IN_BLANK}>
                    Điền ô trống trong câu (TSA)
                  </option>
                  <option value={QuestionType.DRAG_AND_DROP}>
                    Kéo thả (TSA)
                  </option>
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-black uppercase">
                    Điểm số câu này *
                  </Label>
                  <span className="text-[10px] text-muted-foreground font-bold">
                    (0.05 - 10.0đ)
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Input
                    type="number"
                    step="0.05"
                    min="0.05"
                    max="10"
                    value={qPointsInput}
                    onChange={(e) => setQPointsInput(e.target.value)}
                    onBlur={() => {
                      const val = parseFloat(qPointsInput);
                      if (isNaN(val) || val < 0.05) {
                        setQPointsInput("1.0");
                      } else if (val > 10.0) {
                        setQPointsInput("10.0");
                      }
                    }}
                    className="h-9 border-2 border-foreground font-black text-xs text-center"
                    placeholder="0.25 - 10"
                  />
                  <span className="text-xs font-bold text-foreground">
                    điểm
                  </span>
                </div>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {[0.25, 0.5, 1.0, 2.0, 2.5].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setQPointsInput(String(preset))}
                      className={`px-2 py-0.5 rounded border text-[11px] font-bold cursor-pointer transition ${
                        parseFloat(qPointsInput) === preset
                          ? "bg-primary text-black font-black border-foreground"
                          : "bg-muted text-foreground border-foreground/30 hover:bg-muted/80"
                      }`}
                    >
                      {preset}đ
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Nội dung câu hỏi */}
            <div className="space-y-1.5">
              <Label className="text-xs font-black uppercase">
                Nội dung câu hỏi *
              </Label>
              <Textarea
                ref={qTextRef}
                value={qText}
                onChange={(e) => setQText(e.target.value)}
                rows={3}
                required
                className="border-2 border-foreground text-xs font-bold"
              />
            </div>

            {/* Hình ảnh minh họa */}
            <div>
              <QuestionImageUploader
                imageUrl={qImageUrl}
                onImageChange={setQImageUrl}
                disabled={isSavingQuestion}
              />
            </div>

            {/* Phương án đáp án */}
            {qType === QuestionType.FILL_IN_BLANK ||
            qType === QuestionType.DRAG_AND_DROP ? (
              <TsaBlankEditor
                type={qType}
                questionText={qText}
                options={qOptions}
                correctAnswer={qBlankAnswerMap}
                onOptionsChange={setQOptions}
                onCorrectAnswerChange={setQBlankAnswerMap}
                onInsertPlaceholder={(placeholder) => {
                  const el = qTextRef.current;
                  if (!el) {
                    setQText((prev) =>
                      prev ? `${prev} ${placeholder}` : placeholder,
                    );
                    return;
                  }
                  const start = el.selectionStart ?? qText.length;
                  const end = el.selectionEnd ?? qText.length;
                  const nextText =
                    qText.slice(0, start) + placeholder + qText.slice(end);
                  setQText(nextText);
                  requestAnimationFrame(() => {
                    el.focus();
                    const pos = start + placeholder.length;
                    el.setSelectionRange(pos, pos);
                  });
                }}
              />
            ) : qType === QuestionType.SHORT_ANSWER ? (
              <div className="space-y-1.5">
                <Label className="text-xs font-black uppercase">
                  Đáp án chuẩn (Chính xác) *
                </Label>
                <Input
                  value={qShortAnswer}
                  onChange={(e) => setQShortAnswer(e.target.value)}
                  placeholder="Nhập đáp án chuẩn thí sinh cần điền..."
                  required
                  className="border-2 border-foreground text-xs font-bold"
                />
              </div>
            ) : qType === QuestionType.TRUE_FALSE ? (
              <div className="space-y-2">
                <Label className="text-xs font-black uppercase">
                  4 ý Đúng / Sai *
                </Label>
                {qTfSubitems.map((item, idx) => (
                  <div key={item.id} className="flex items-center gap-2">
                    <span className="font-mono font-black text-xs uppercase px-2 py-1 border border-foreground bg-muted shrink-0">
                      Ý {item.id.toUpperCase()}
                    </span>
                    <Input
                      value={item.text}
                      onChange={(e) => {
                        const val = e.target.value;
                        setQTfSubitems((prev) =>
                          prev.map((sub, i) =>
                            i === idx ? { ...sub, text: val } : sub,
                          ),
                        );
                      }}
                      placeholder={`Nội dung ý ${item.id.toUpperCase()}...`}
                      className="border-2 border-foreground text-xs font-medium flex-1 h-8"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setQTfSubitems((prev) =>
                          prev.map((sub, i) =>
                            i === idx ? { ...sub, isTrue: !sub.isTrue } : sub,
                          ),
                        );
                      }}
                      className={`px-2.5 py-1 rounded border-2 border-foreground text-xs font-black uppercase shrink-0 transition ${
                        item.isTrue
                          ? "bg-emerald-400 text-black"
                          : "bg-rose-400 text-black"
                      }`}
                    >
                      {item.isTrue ? "ĐÚNG" : "SAI"}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                <Label className="text-xs font-black uppercase">
                  Các lựa chọn (Tích chọn đáp án đúng) *
                </Label>
                {qOptions.map((opt) => {
                  const isChecked = qCorrectAnswer === opt.id;
                  return (
                    <div key={opt.id} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setQCorrectAnswer(opt.id)}
                        className={`h-8 w-8 rounded border-2 border-foreground flex items-center justify-center font-black text-xs uppercase shrink-0 transition ${
                          isChecked
                            ? "bg-primary text-black shadow-[1px_1px_0px_hsl(var(--shadow-color))]"
                            : "bg-muted text-foreground hover:bg-accent/40"
                        }`}
                      >
                        {opt.id}
                      </button>
                      <Input
                        value={opt.text}
                        onChange={(e) => {
                          const val = e.target.value;
                          setQOptions((prev) =>
                            prev.map((o) =>
                              o.id === opt.id ? { ...o, text: val } : o,
                            ),
                          );
                        }}
                        placeholder={`Lựa chọn ${opt.id}...`}
                        className={`border-2 border-foreground text-xs font-medium flex-1 h-8 ${
                          isChecked ? "bg-primary/10" : ""
                        }`}
                      />
                      {isChecked && (
                        <Badge className="bg-primary text-black border border-foreground text-[10px] font-black shrink-0">
                          ĐÚNG
                        </Badge>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Lời giải chi tiết */}
            <div className="space-y-1.5">
              <Label className="text-xs font-black uppercase">
                Lời giải chi tiết / Giải thích (Tùy chọn)
              </Label>
              <Textarea
                value={qExplanation}
                onChange={(e) => setQExplanation(e.target.value)}
                placeholder="Giải thích vì sao đáp án đúng..."
                rows={2}
                className="border-2 border-foreground text-xs font-medium"
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-foreground/15">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsQuestionModalOpen(false)}
                className="border-2 border-foreground font-bold text-xs"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={isSavingQuestion}
                className="bg-primary text-black font-black uppercase text-xs border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
              >
                {isSavingQuestion ? "Đang lưu..." : "Xác nhận lưu câu hỏi"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
