"use client";

import * as React from "react";
import {
  Settings,
  Edit3,
  Save,
  FileQuestion,
  FileCheck,
  Eye,
  Clock,
  Shuffle,
  Lock,
  Trophy,
  Loader2,
  RotateCcw,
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
import { parseTrueFalseMap, formatTrueFalseMap } from "@/lib/quiz/scoring";
import { toast } from "sonner";

interface QuestionOption {
  id: string;
  text: string;
}

interface QuestionData {
  id: string;
  libraryId: string;
  text: string;
  type: QuestionType;
  options: QuestionOption[] | unknown;
  correctAnswer: string;
  explanation: string | null;
  points?: number;
  orderIndex: number;
}

interface ExamEditingData {
  id: string;
  title: string;
  description: string | null;
  timeLimitMinutes: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showResultsMode: "FULL" | "SCORE_ONLY";
  maxAttempts: number | null;
  accessCode: string | null;
  showRanking: boolean;
  allowRetake?: boolean;
  isActive: boolean;
  questionIds: string[];
  questionCount: number;
  library: {
    id: string;
    name: string;
    topic: string | null;
    questions: QuestionData[];
  };
}

interface EditExamDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  examId: string | null;
  onExamUpdated?: () => void;
}

export function EditExamDialog({
  open,
  onOpenChange,
  examId,
  onExamUpdated,
}: EditExamDialogProps) {
  const [activeTab, setActiveTab] = React.useState<"settings" | "questions">(
    "settings",
  );
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [isSaving, setIsSaving] = React.useState<boolean>(false);
  const [errorMsg, setErrorMsg] = React.useState<string>("");

  // Exam settings state
  const [examData, setExamData] = React.useState<ExamEditingData | null>(null);
  const [title, setTitle] = React.useState<string>("");
  const [description, setDescription] = React.useState<string>("");
  const [timeLimitMinutes, setTimeLimitMinutes] = React.useState<number>(15);
  const [isCustomTime, setIsCustomTime] = React.useState<boolean>(false);
  const [customMinutesInput, setCustomMinutesInput] =
    React.useState<string>("15");
  const [shuffleQuestions, setShuffleQuestions] = React.useState<boolean>(true);
  const [shuffleOptions, setShuffleOptions] = React.useState<boolean>(false);
  const [showResultsMode, setShowResultsMode] = React.useState<
    "FULL" | "SCORE_ONLY"
  >("FULL");
  const [maxAttemptsPreset, setMaxAttemptsPreset] = React.useState<number>(0);
  const [customMaxAttempts, setCustomMaxAttempts] = React.useState<string>("2");
  const [accessCode, setAccessCode] = React.useState<string>("");
  const [showRanking, setShowRanking] = React.useState<boolean>(true);
  const [allowRetake, setAllowRetake] = React.useState<boolean>(true);
  const [isActive, setIsActive] = React.useState<boolean>(true);

  // Selected question IDs in the exam
  const [selectedQuestionIds, setSelectedQuestionIds] = React.useState<
    string[]
  >([]);

  // Sub-dialog state for editing individual question
  const [editingQuestion, setEditingQuestion] =
    React.useState<QuestionData | null>(null);
  const [isQuestionModalOpen, setIsQuestionModalOpen] =
    React.useState<boolean>(false);
  const [qText, setQText] = React.useState<string>("");
  const [qType, setQType] = React.useState<QuestionType>(
    QuestionType.MULTIPLE_CHOICE,
  );
  const [qPoints, setQPoints] = React.useState<number>(1.0);
  const [qShortAnswer, setQShortAnswer] = React.useState<string>("");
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
  const [qCorrectAnswer, setQCorrectAnswer] = React.useState<string>("A");
  const [qExplanation, setQExplanation] = React.useState<string>("");
  const [isSavingQuestion, setIsSavingQuestion] =
    React.useState<boolean>(false);
  const [questionError, setQuestionError] = React.useState<string>("");

  // Fetch exam details on open
  React.useEffect(() => {
    if (!open || !examId) return;

    let isMounted = true;

    fetch(`/api/exams/${examId}`)
      .then((res) => {
        if (!res.ok) throw new Error("Không thể tải thông tin bài kiểm tra.");
        return res.json();
      })
      .then((json) => {
        if (!isMounted) return;
        setIsLoading(false);
        const exam: ExamEditingData = json.data;
        setExamData(exam);
        setTitle(exam.title || "");
        setDescription(exam.description || "");

        const tm = exam.timeLimitMinutes ?? 15;
        if ([0, 15, 30, 45, 60].includes(tm)) {
          setTimeLimitMinutes(tm);
          setIsCustomTime(false);
        } else {
          setIsCustomTime(true);
          setCustomMinutesInput(String(tm));
        }

        setShuffleQuestions(exam.shuffleQuestions ?? true);
        setShuffleOptions(exam.shuffleOptions ?? false);
        setShowResultsMode(exam.showResultsMode ?? "FULL");

        const ma = exam.maxAttempts ?? 0;
        if (ma === 0 || ma === 1) {
          setMaxAttemptsPreset(ma);
        } else {
          setMaxAttemptsPreset(-1);
          setCustomMaxAttempts(String(ma));
        }

        setAccessCode(exam.accessCode || "");
        setShowRanking(exam.showRanking ?? true);
        setAllowRetake(exam.allowRetake ?? true);
        setIsActive(exam.isActive ?? true);

        const currentQIds = Array.isArray(exam.questionIds)
          ? (exam.questionIds as string[])
          : [];
        setSelectedQuestionIds(currentQIds);
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setErrorMsg(
            err instanceof Error ? err.message : "Đã có lỗi xảy ra khi tải.",
          );
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [open, examId]);

  // Toggle question inclusion in exam
  const handleToggleQuestion = (qId: string) => {
    setSelectedQuestionIds((prev) =>
      prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId],
    );
  };

  const handleSelectAllQuestions = () => {
    if (!examData) return;
    const allIds = examData.library.questions.map((q) => q.id);
    setSelectedQuestionIds(allIds);
  };

  const handleDeselectAllQuestions = () => {
    setSelectedQuestionIds([]);
  };

  // Open modal to edit question
  const handleOpenEditQuestion = (q: QuestionData) => {
    setEditingQuestion(q);
    setQText(q.text);
    setQType(q.type);
    setQPoints(q.points ?? 1.0);
    setQExplanation(q.explanation || "");
    setQuestionError("");

    if (q.type === QuestionType.SHORT_ANSWER) {
      setQShortAnswer(q.correctAnswer || "");
      setQOptions([]);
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

  // Submit edit question directly to /api/questions/[id]
  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion) return;

    if (!qText.trim()) {
      setQuestionError("Nội dung câu hỏi không được để trống.");
      return;
    }

    let finalOptions: QuestionOption[] = [];
    let finalCorrectAnswer = "";

    if (qType === QuestionType.SHORT_ANSWER) {
      if (!qShortAnswer.trim()) {
        setQuestionError("Vui lòng nhập đáp án đúng cho câu hỏi điền từ/số.");
        return;
      }
      finalOptions = [];
      finalCorrectAnswer = qShortAnswer.trim();
    } else if (qType === QuestionType.TRUE_FALSE) {
      for (const sub of qTfSubitems) {
        if (!sub.text.trim()) {
          setQuestionError(
            `Nội dung ý (${sub.id.toUpperCase()}) không được để trống.`,
          );
          return;
        }
      }
      finalOptions = qTfSubitems.map((s) => ({
        id: s.id,
        text: s.text.trim(),
      }));
      finalCorrectAnswer = formatTrueFalseMap(
        qTfSubitems.reduce(
          (acc, cur) => {
            acc[cur.id] = cur.isTrue;
            return acc;
          },
          {} as Record<string, boolean>,
        ),
      );
    } else {
      for (const opt of qOptions) {
        if (!opt.text.trim()) {
          setQuestionError(`Lựa chọn (${opt.id}) không được để trống.`);
          return;
        }
      }
      if (!qCorrectAnswer) {
        setQuestionError("Vui lòng chọn đáp án đúng.");
        return;
      }
      finalOptions = qOptions;
      finalCorrectAnswer = qCorrectAnswer;
    }

    setIsSavingQuestion(true);
    setQuestionError("");

    try {
      const res = await fetch(`/api/questions/${editingQuestion.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: qText.trim(),
          type: qType,
          options: finalOptions,
          correctAnswer: finalCorrectAnswer,
          points: Number(qPoints) > 0 ? Number(qPoints) : 1.0,
          explanation: qExplanation.trim() || undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Không thể cập nhật câu hỏi.");
      }

      const updatedQuestion: QuestionData = json.data;

      // Update local state in examData
      setExamData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          library: {
            ...prev.library,
            questions: prev.library.questions.map((q) =>
              q.id === updatedQuestion.id ? updatedQuestion : q,
            ),
          },
        };
      });

      toast.success("Đã cập nhật câu hỏi thành công!");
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

  // Submit all changes to Exam
  const handleSaveExam = async () => {
    if (!examId) return;

    if (!title.trim()) {
      setErrorMsg("Tiêu đề bài kiểm tra không được để trống.");
      return;
    }

    if (selectedQuestionIds.length === 0) {
      setErrorMsg("Bài kiểm tra phải có ít nhất 1 câu hỏi được chọn.");
      return;
    }

    const finalTime = isCustomTime
      ? parseInt(customMinutesInput, 10) || 15
      : timeLimitMinutes;

    const finalMaxAttempts =
      maxAttemptsPreset === -1
        ? parseInt(customMaxAttempts, 10) || 0
        : maxAttemptsPreset;

    setIsSaving(true);
    setErrorMsg("");

    try {
      const res = await fetch(`/api/exams/${examId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || null,
          timeLimitMinutes: finalTime,
          shuffleQuestions,
          shuffleOptions,
          showResultsMode,
          maxAttempts: finalMaxAttempts,
          accessCode: accessCode.trim() || null,
          showRanking,
          allowRetake,
          isActive,
          questionIds: selectedQuestionIds,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Không thể lưu bài kiểm tra.");
      }

      toast.success("Cập nhật bài kiểm tra thành công!");
      if (onExamUpdated) {
        onExamUpdated();
      }
      onOpenChange(false);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Đã có lỗi xảy ra khi lưu.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[calc(100%-2rem)] sm:max-w-3xl max-h-[90vh] overflow-y-auto border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] p-5 sm:p-7">
          <DialogHeader className="border-b-2 border-foreground/20 pb-4 text-left">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-foreground bg-primary shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                <Settings className="h-5 w-5 text-black" />
              </span>
              <div>
                <DialogTitle className="text-xl font-black uppercase tracking-tight">
                  Cài đặt & Sửa đề bài kiểm tra
                </DialogTitle>
                <DialogDescription className="text-xs font-semibold text-muted-foreground mt-0.5">
                  Chỉnh sửa cấu hình thi, thời gian, bảo mật và nội dung chi
                  tiết từng câu hỏi
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {errorMsg && (
            <div className="rounded border-2 border-destructive bg-destructive/10 p-3 text-xs font-bold text-destructive">
              {errorMsg}
            </div>
          )}

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-3">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-xs font-bold text-muted-foreground">
                Đang tải thông tin bài kiểm tra...
              </p>
            </div>
          ) : (
            <div className="space-y-4 pt-1">
              {/* Tab Navigation */}
              <div className="grid grid-cols-2 gap-2 border-b-2 border-foreground/20 pb-3">
                <button
                  type="button"
                  onClick={() => setActiveTab("settings")}
                  className={`py-2 px-3 rounded-lg border-2 border-foreground font-black text-xs uppercase transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    activeTab === "settings"
                      ? "bg-primary text-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  }`}
                >
                  <Settings className="h-4 w-4" />
                  Tab 1: Cài đặt bài thi
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("questions")}
                  className={`py-2 px-3 rounded-lg border-2 border-foreground font-black text-xs uppercase transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    activeTab === "questions"
                      ? "bg-primary text-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  }`}
                >
                  <FileQuestion className="h-4 w-4" />
                  Tab 2: Danh sách & Sửa câu hỏi ({
                    selectedQuestionIds.length
                  } / {examData?.library.questions.length ?? 0})
                </button>
              </div>

              {/* ================= TAB 1: CÀI ĐẶT BÀI THI ================= */}
              {activeTab === "settings" && (
                <div className="space-y-4">
                  {/* Trạng thái bài thi (Active / Closed) */}
                  <div className="flex items-center justify-between p-3 rounded-lg border-2 border-foreground bg-muted/30">
                    <div>
                      <span className="text-xs font-black uppercase block text-foreground">
                        Trạng thái nhận bài thi
                      </span>
                      <span className="text-[11px] font-medium text-muted-foreground">
                        {isActive
                          ? "Bài thi đang MỞ - Thí sinh có thể truy cập và nộp bài bình thường"
                          : "Bài thi đang ĐÓNG - Thí sinh truy cập sẽ nhận thông báo bài thi đã kết thúc"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsActive(!isActive)}
                      className={`px-3 py-1.5 rounded border-2 border-foreground text-xs font-black uppercase transition cursor-pointer ${
                        isActive
                          ? "bg-emerald-400 text-black shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                          : "bg-destructive text-white"
                      }`}
                    >
                      {isActive ? "Đang Mở (Active)" : "Đã Đóng (Closed)"}
                    </button>
                  </div>

                  {/* Tiêu đề & Mô tả */}
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="editExamTitle"
                      className="text-xs font-black uppercase"
                    >
                      Tên bài kiểm tra
                    </Label>
                    <Input
                      id="editExamTitle"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Nhập tiêu đề bài kiểm tra..."
                      required
                      className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="editExamDesc"
                      className="text-xs font-black uppercase"
                    >
                      Ghi chú / Lời dặn dò thí sinh (Tùy chọn)
                    </Label>
                    <Textarea
                      id="editExamDesc"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Lời dặn trước khi làm bài..."
                      rows={2}
                      className="border-2 border-foreground text-xs font-medium"
                    />
                  </div>

                  {/* Thời gian làm bài */}
                  <div className="space-y-2 border-t border-foreground/15 pt-3">
                    <Label className="text-xs font-black uppercase flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-primary" />
                      Thời gian làm bài thi
                    </Label>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {[
                        { label: "15p", val: 15 },
                        { label: "30p", val: 30 },
                        { label: "45p", val: 45 },
                        { label: "60p", val: 60 },
                        { label: "Vô hạn", val: 0 },
                        { label: "Tùy chỉnh", val: -1 },
                      ].map((t) => {
                        const isSelected =
                          t.val === -1
                            ? isCustomTime
                            : !isCustomTime && timeLimitMinutes === t.val;
                        return (
                          <button
                            key={t.label}
                            type="button"
                            onClick={() => {
                              if (t.val === -1) {
                                setIsCustomTime(true);
                              } else {
                                setIsCustomTime(false);
                                setTimeLimitMinutes(t.val);
                              }
                            }}
                            className={`p-2 rounded border-2 border-foreground text-xs font-bold transition-all cursor-pointer ${
                              isSelected
                                ? "bg-primary text-black font-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                                : "bg-muted text-foreground hover:bg-accent/40"
                            }`}
                          >
                            {t.label}
                          </button>
                        );
                      })}
                    </div>

                    {isCustomTime && (
                      <div className="flex items-center gap-2 pt-1">
                        <span className="text-xs font-bold text-muted-foreground">
                          Số phút:
                        </span>
                        <Input
                          type="number"
                          min={1}
                          max={300}
                          value={customMinutesInput}
                          onChange={(e) =>
                            setCustomMinutesInput(e.target.value)
                          }
                          className="w-20 h-8 border-2 border-foreground font-black text-center text-xs"
                        />
                        <span className="text-xs font-bold">phút</span>
                      </div>
                    )}
                  </div>

                  {/* Chế độ xem kết quả */}
                  <div className="space-y-2 border-t border-foreground/15 pt-3">
                    <Label className="text-xs font-black uppercase flex items-center gap-1.5">
                      <Eye className="h-4 w-4 text-primary" />
                      Chế độ xem kết quả sau khi nộp bài
                    </Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setShowResultsMode("FULL")}
                        className={`p-2.5 rounded border-2 text-left transition-all cursor-pointer ${
                          showResultsMode === "FULL"
                            ? "border-foreground bg-primary/20 text-foreground font-black shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                            : "border-foreground/40 bg-muted/30 text-muted-foreground hover:bg-muted/60"
                        }`}
                      >
                        <span className="text-xs font-bold block text-foreground">
                          🟢 Xem đầy đủ (Điểm + Đáp án)
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowResultsMode("SCORE_ONLY")}
                        className={`p-2.5 rounded border-2 text-left transition-all cursor-pointer ${
                          showResultsMode === "SCORE_ONLY"
                            ? "border-foreground bg-primary/20 text-foreground font-black shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                            : "border-foreground/40 bg-muted/30 text-muted-foreground hover:bg-muted/60"
                        }`}
                      >
                        <span className="text-xs font-bold block text-foreground">
                          🔒 Chỉ xem điểm số (Bảo mật)
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Giới hạn số lượt làm bài & Mật mã */}
                  <div className="space-y-3 border-t border-foreground/15 pt-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-black uppercase flex items-center gap-1.5">
                          <FileCheck className="h-4 w-4 text-primary" />
                          Số lượt làm bài
                        </Label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[
                            { label: "Vô hạn", val: 0 },
                            { label: "1 lần", val: 1 },
                            { label: "Tùy chỉnh", val: -1 },
                          ].map((p) => {
                            const isSel = maxAttemptsPreset === p.val;
                            return (
                              <button
                                key={p.label}
                                type="button"
                                onClick={() => setMaxAttemptsPreset(p.val)}
                                className={`p-1.5 rounded border-2 border-foreground text-xs font-bold transition-all cursor-pointer ${
                                  isSel
                                    ? "bg-primary text-black font-black shadow-[1px_1px_0px_hsl(var(--shadow-color))]"
                                    : "bg-muted text-foreground hover:bg-accent/40"
                                }`}
                              >
                                {p.label}
                              </button>
                            );
                          })}
                        </div>
                        {maxAttemptsPreset === -1 && (
                          <div className="flex items-center gap-2 pt-1">
                            <Input
                              type="number"
                              min={1}
                              max={100}
                              value={customMaxAttempts}
                              onChange={(e) =>
                                setCustomMaxAttempts(e.target.value)
                              }
                              className="w-20 h-7 border-2 border-foreground font-black text-center text-xs"
                            />
                            <span className="text-[11px] font-bold text-muted-foreground">
                              lượt / thí sinh
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <Label
                          htmlFor="editAccessCode"
                          className="text-xs font-black uppercase flex items-center gap-1.5"
                        >
                          <Lock className="h-4 w-4 text-primary" />
                          Mật mã bài thi (Tùy chọn)
                        </Label>
                        <Input
                          id="editAccessCode"
                          type="text"
                          value={accessCode}
                          onChange={(e) => setAccessCode(e.target.value)}
                          placeholder="VD: TOAN12A1 (bỏ trống nếu tự do)"
                          className="h-8 border-2 border-foreground text-xs font-bold"
                        />
                      </div>
                    </div>

                    {/* Bảng xếp hạng toggle & Quyền làm lại đề */}
                    <div className="space-y-1.5">
                      <label className="flex items-center gap-2.5 p-2 rounded border border-foreground/40 bg-muted/30 cursor-pointer hover:bg-muted/60 transition">
                        <input
                          type="checkbox"
                          checked={showRanking}
                          onChange={(e) => setShowRanking(e.target.checked)}
                          className="h-4 w-4 rounded border-2 border-foreground accent-primary"
                        />
                        <div className="flex items-center gap-1.5">
                          <Trophy className="h-3.5 w-3.5 text-amber-500" />
                          <span className="text-xs font-bold">
                            Hiển thị Bảng xếp hạng công khai cho học sinh xem
                          </span>
                        </div>
                      </label>

                      <label className="flex items-center gap-2.5 p-2 rounded border border-foreground/40 bg-muted/30 cursor-pointer hover:bg-muted/60 transition">
                        <input
                          type="checkbox"
                          checked={allowRetake}
                          onChange={(e) => setAllowRetake(e.target.checked)}
                          className="h-4 w-4 rounded border-2 border-foreground accent-primary"
                        />
                        <div className="flex items-center gap-1.5">
                          <RotateCcw className="h-3.5 w-3.5 text-blue-500" />
                          <span className="text-xs font-bold">
                            Cho phép thí sinh làm lại đề thi trong lịch sử
                          </span>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Tùy chọn xáo trộn */}
                  <div className="space-y-2 border-t border-foreground/15 pt-3">
                    <Label className="text-xs font-black uppercase flex items-center gap-1.5">
                      <Shuffle className="h-4 w-4 text-primary" />
                      Tùy chọn xáo trộn
                    </Label>
                    <div className="space-y-1.5">
                      <label className="flex items-center gap-2.5 p-2 rounded border border-foreground/40 bg-muted/30 cursor-pointer hover:bg-muted/60 transition">
                        <input
                          type="checkbox"
                          checked={shuffleQuestions}
                          onChange={(e) =>
                            setShuffleQuestions(e.target.checked)
                          }
                          className="h-4 w-4 rounded border-2 border-foreground accent-primary"
                        />
                        <span className="text-xs font-bold">
                          Xáo trộn thứ tự câu hỏi khi làm bài
                        </span>
                      </label>
                      <label className="flex items-center gap-2.5 p-2 rounded border border-foreground/40 bg-muted/30 cursor-pointer hover:bg-muted/60 transition">
                        <input
                          type="checkbox"
                          checked={shuffleOptions}
                          onChange={(e) => setShuffleOptions(e.target.checked)}
                          className="h-4 w-4 rounded border-2 border-foreground accent-primary"
                        />
                        <span className="text-xs font-bold">
                          Xáo trộn thứ tự các lựa chọn (A, B, C, D)
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* ================= TAB 2: DANH SÁCH & SỬA CÂU HỎI ================= */}
              {activeTab === "questions" && (
                <div className="space-y-4">
                  {/* Summary bar & actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg border-2 border-foreground bg-primary/15">
                    <div>
                      <span className="text-xs font-black uppercase block text-foreground">
                        Đang chọn: {selectedQuestionIds.length} /{" "}
                        {examData?.library.questions.length ?? 0} câu hỏi cho
                        bài thi
                      </span>
                      <span className="text-[11px] font-medium text-muted-foreground">
                        Tích chọn câu hỏi bạn muốn đưa vào bài thi, hoặc bấm
                        &quot;Sửa câu hỏi&quot; để chỉnh sửa đề/đáp án.
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={handleSelectAllQuestions}
                        className="h-7 text-xs font-bold border border-foreground"
                      >
                        Chọn tất cả
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={handleDeselectAllQuestions}
                        className="h-7 text-xs font-bold border border-foreground"
                      >
                        Bỏ chọn hết
                      </Button>
                    </div>
                  </div>

                  {/* Question cards list */}
                  <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
                    {examData?.library.questions.map((q, idx) => {
                      const isSelected = selectedQuestionIds.includes(q.id);
                      const points = q.points ?? 1.0;

                      return (
                        <div
                          key={q.id}
                          className={`p-3.5 rounded-lg border-2 transition-all ${
                            isSelected
                              ? "border-foreground bg-card shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                              : "border-foreground/30 bg-muted/20 opacity-70"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleToggleQuestion(q.id)}
                                className="h-4 w-4 rounded border-2 border-foreground accent-primary cursor-pointer"
                              />
                              <span className="font-mono font-black text-xs uppercase px-1.5 py-0.5 border border-foreground bg-muted">
                                #{idx + 1}
                              </span>
                              <Badge
                                variant="outline"
                                className="border border-foreground font-bold text-[10px]"
                              >
                                {q.type === QuestionType.SHORT_ANSWER
                                  ? "Điền đáp án"
                                  : q.type === QuestionType.TRUE_FALSE
                                    ? "Đúng / Sai"
                                    : "Trắc nghiệm"}
                              </Badge>
                              <Badge className="bg-primary/30 text-foreground border border-foreground font-black text-[10px]">
                                {points}đ
                              </Badge>
                            </div>

                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleOpenEditQuestion(q)}
                              className="h-7 bg-primary text-black font-black uppercase text-xs border border-foreground shadow-[1px_1px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
                            >
                              <Edit3 className="mr-1 h-3 w-3" /> Sửa câu hỏi
                            </Button>
                          </div>

                          <p
                            onClick={() => handleOpenEditQuestion(q)}
                            className="text-xs sm:text-sm font-bold text-foreground mb-2 line-clamp-2 cursor-pointer hover:text-primary transition-colors"
                            title="Bấm để chỉnh sửa câu hỏi này"
                          >
                            {q.text}
                          </p>

                          {/* Quick preview of options or answer */}
                          {q.type === QuestionType.SHORT_ANSWER ? (
                            <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                              Đáp án: <strong>{q.correctAnswer}</strong>
                            </div>
                          ) : q.type === QuestionType.TRUE_FALSE ? (
                            <div className="text-xs text-muted-foreground line-clamp-1">
                              Đáp án: {q.correctAnswer}
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                Đáp án đúng: ({q.correctAnswer})
                              </span>
                            </div>
                          )}

                          {q.explanation && (
                            <p className="mt-1.5 text-[11px] italic text-muted-foreground line-clamp-1">
                              <strong>Giải thích:</strong> {q.explanation}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Dialog Footer */}
              <DialogFooter className="gap-2 sm:gap-0 pt-3 border-t border-foreground/15">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="border-2 border-foreground font-bold"
                >
                  Đóng
                </Button>
                <Button
                  type="button"
                  onClick={handleSaveExam}
                  disabled={isSaving || selectedQuestionIds.length === 0}
                  className="bg-primary text-black font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
                >
                  <Save className="mr-1.5 h-4 w-4" />
                  {isSaving ? "Đang lưu..." : "Lưu thay đổi bài kiểm tra"}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ================= SUB-DIALOG: CHỈNH SỬA NỘI DUNG CÂU HỎI ================= */}
      <Dialog
        open={isQuestionModalOpen}
        onOpenChange={(v) => {
          if (!v) {
            setIsQuestionModalOpen(false);
            setEditingQuestion(null);
          }
        }}
      >
        <DialogContent className="w-[calc(100%-2rem)] sm:max-w-xl max-h-[85vh] overflow-y-auto border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] p-5 sm:p-6 z-50">
          <DialogHeader className="border-b-2 border-foreground/20 pb-3 text-left">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-foreground bg-primary shadow-[1px_1px_0px_hsl(var(--shadow-color))]">
                <Edit3 className="h-4 w-4 text-black" />
              </span>
              <div>
                <DialogTitle className="text-lg font-black uppercase tracking-tight">
                  Chỉnh sửa câu hỏi
                </DialogTitle>
                <DialogDescription className="text-xs font-semibold text-muted-foreground">
                  Thay đổi đề bài, các lựa chọn, đáp án đúng và lời giải
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {questionError && (
            <div className="rounded border-2 border-destructive bg-destructive/10 p-2.5 text-xs font-bold text-destructive">
              {questionError}
            </div>
          )}

          <form onSubmit={handleSaveQuestion} className="space-y-4 pt-1">
            {/* Đề bài */}
            <div className="space-y-1">
              <Label className="text-xs font-black uppercase">
                Nội dung câu hỏi
              </Label>
              <Textarea
                value={qText}
                onChange={(e) => setQText(e.target.value)}
                rows={3}
                required
                className="border-2 border-foreground font-bold text-xs"
              />
            </div>

            {/* Loại câu & Điểm số */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-black uppercase">
                  Loại câu hỏi
                </Label>
                <select
                  value={qType}
                  onChange={(e) => setQType(e.target.value as QuestionType)}
                  className="w-full h-9 rounded border-2 border-foreground bg-background px-2 text-xs font-bold"
                >
                  <option value={QuestionType.MULTIPLE_CHOICE}>
                    Trắc nghiệm (Nhiều lựa chọn)
                  </option>
                  <option value={QuestionType.TRUE_FALSE}>
                    Đúng / Sai (4 ý chuẩn THPT)
                  </option>
                  <option value={QuestionType.SHORT_ANSWER}>
                    Điền từ / Trả lời ngắn
                  </option>
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-black uppercase">Điểm số</Label>
                <Input
                  type="number"
                  step="0.25"
                  min="0.25"
                  max="10"
                  value={qPoints}
                  onChange={(e) =>
                    setQPoints(parseFloat(e.target.value) || 1.0)
                  }
                  className="h-9 border-2 border-foreground font-black text-xs"
                />
              </div>
            </div>

            {/* Render form based on Question Type */}
            {qType === QuestionType.SHORT_ANSWER ? (
              <div className="space-y-1 rounded-lg border-2 border-foreground bg-muted/40 p-3">
                <Label className="text-xs font-black uppercase text-foreground">
                  Đáp án chính xác
                </Label>
                <Input
                  value={qShortAnswer}
                  onChange={(e) => setQShortAnswer(e.target.value)}
                  placeholder="Nhập từ hoặc số đáp án đúng..."
                  required
                  className="border-2 border-foreground font-bold text-xs"
                />
              </div>
            ) : qType === QuestionType.TRUE_FALSE ? (
              <div className="space-y-2 rounded-lg border-2 border-foreground bg-muted/40 p-3">
                <Label className="text-xs font-black uppercase">
                  4 Nhận định Đúng / Sai:
                </Label>
                {qTfSubitems.map((sub, idx) => (
                  <div
                    key={sub.id}
                    className="flex items-center gap-2 p-2 rounded border border-foreground/30 bg-background"
                  >
                    <span className="font-mono font-black text-xs uppercase px-1.5 py-0.5 border border-foreground bg-muted rounded">
                      {sub.id})
                    </span>
                    <Input
                      value={sub.text}
                      onChange={(e) => {
                        const val = e.target.value;
                        setQTfSubitems((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, text: val } : s,
                          ),
                        );
                      }}
                      placeholder={`Nội dung ý (${sub.id})...`}
                      className="flex-1 h-8 text-xs font-medium border"
                    />
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setQTfSubitems((prev) =>
                            prev.map((s, i) =>
                              i === idx ? { ...s, isTrue: true } : s,
                            ),
                          );
                        }}
                        className={`px-2 py-1 rounded text-[11px] font-black border ${
                          sub.isTrue
                            ? "bg-emerald-500 text-white border-emerald-600"
                            : "bg-muted text-muted-foreground border-foreground/20"
                        }`}
                      >
                        ĐÚNG
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setQTfSubitems((prev) =>
                            prev.map((s, i) =>
                              i === idx ? { ...s, isTrue: false } : s,
                            ),
                          );
                        }}
                        className={`px-2 py-1 rounded text-[11px] font-black border ${
                          !sub.isTrue
                            ? "bg-rose-500 text-white border-rose-600"
                            : "bg-muted text-muted-foreground border-foreground/20"
                        }`}
                      >
                        SAI
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* MULTIPLE_CHOICE */
              <div className="space-y-2 rounded-lg border-2 border-foreground bg-muted/40 p-3">
                <Label className="text-xs font-black uppercase">
                  Các lựa chọn & Đáp án đúng:
                </Label>
                {qOptions.map((opt, idx) => (
                  <div key={opt.id} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correctOption"
                      checked={qCorrectAnswer === opt.id}
                      onChange={() => setQCorrectAnswer(opt.id)}
                      className="h-4 w-4 accent-primary cursor-pointer"
                    />
                    <span className="font-mono font-black text-xs uppercase px-1.5 py-0.5 border border-foreground bg-background">
                      {opt.id}
                    </span>
                    <Input
                      value={opt.text}
                      onChange={(e) => {
                        const val = e.target.value;
                        setQOptions((prev) =>
                          prev.map((o, i) =>
                            i === idx ? { ...o, text: val } : o,
                          ),
                        );
                      }}
                      placeholder={`Lựa chọn ${opt.id}...`}
                      className="flex-1 h-8 text-xs font-medium border"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Lời giải thích */}
            <div className="space-y-1">
              <Label className="text-xs font-black uppercase">
                Lời giải thích chi tiết (Tùy chọn)
              </Label>
              <Textarea
                value={qExplanation}
                onChange={(e) => setQExplanation(e.target.value)}
                placeholder="Giải thích vì sao đáp án này đúng..."
                rows={2}
                className="border-2 border-foreground text-xs"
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
                {isSavingQuestion ? "Đang lưu..." : "Cập nhật câu hỏi"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
