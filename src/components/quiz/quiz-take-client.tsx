"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Send,
  AlertTriangle,
  Clock,
  Info,
  ListChecks,
  Play,
  Shuffle,
  GraduationCap,
  User,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { QuizQuestionSafe } from "@/services/quiz.service";
import { parseTrueFalseMap, formatTrueFalseMap } from "@/lib/quiz/scoring";
import {
  clearQuizDraft,
  loadQuizDraft,
  saveQuizDraft,
} from "@/lib/quiz/draft-storage";
import { ImageLightbox } from "@/components/ui/image-lightbox";
import { MathText } from "@/components/math/math-text";
import { InlineBlankQuestion } from "@/components/question/inline-blank-question";
import { DragDropQuestion } from "@/components/question/drag-drop-question";
import { toast } from "sonner";

interface QuizTakeClientProps {
  library: {
    id: string;
    name: string;
    topic: string | null;
    description: string | null;
  };
  questions: QuizQuestionSafe[];
  userEmail?: string | null;
  isLoggedIn?: boolean;
}

function shuffleArray<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function QuizTakeClient({
  library,
  questions,
  isLoggedIn = true,
}: QuizTakeClientProps) {
  const router = useRouter();

  // Guest participant name
  const [guestName, setGuestName] = React.useState<string>("");

  // Pre-exam setup states
  const [isStarted, setIsStarted] = React.useState<boolean>(false);
  const [timeLimitMinutes, setTimeLimitMinutes] = React.useState<number>(15);
  const [customMinutesInput, setCustomMinutesInput] =
    React.useState<string>("15");
  const [isCustomTime, setIsCustomTime] = React.useState<boolean>(false);
  const [shuffleQuestions, setShuffleQuestions] = React.useState<boolean>(true);
  const [shuffleOptions, setShuffleOptions] = React.useState<boolean>(false);

  // Active quiz states
  const [activeQuestions, setActiveQuestions] =
    React.useState<QuizQuestionSafe[]>(questions);
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [activeQuestionIndex, setActiveQuestionIndex] =
    React.useState<number>(0);
  const [isConfirmOpen, setIsConfirmOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState("");
  const [startedAt, setStartedAt] = React.useState<Date>(new Date());
  const [remainingSeconds, setRemainingSeconds] = React.useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = React.useState<number>(0);
  const [isTimeOutModalOpen, setIsTimeOutModalOpen] =
    React.useState<boolean>(false);
  const [isMobilePaletteOpen, setIsMobilePaletteOpen] =
    React.useState<boolean>(false);

  const draftKey = `quiz-draft:${library.id}`;

  React.useEffect(() => {
    if (!isStarted) return;
    saveQuizDraft(draftKey, answers);
  }, [answers, draftKey, isStarted]);

  const totalQuestions = activeQuestions.length;
  const answeredCount = Object.keys(answers).length;
  const progressPercent = Math.round((answeredCount / totalQuestions) * 100);

  // Handle starting exam with options
  const handleStartExam = () => {
    let processed = [...questions];
    if (shuffleQuestions) {
      processed = shuffleArray(processed);
    }
    if (shuffleOptions) {
      processed = processed.map((q) => {
        if (
          q.type === "TRUE_FALSE" ||
          q.type === "SHORT_ANSWER" ||
          q.type === "FILL_IN_BLANK"
        ) {
          return q;
        }
        return {
          ...q,
          options: shuffleArray(q.options),
        };
      });
    }

    setActiveQuestions(processed);

    const savedDraft = loadQuizDraft(draftKey);
    if (savedDraft) {
      const validIds = new Set(questions.map((q) => q.id));
      const filtered: Record<string, string> = {};
      for (const [k, v] of Object.entries(savedDraft)) {
        if (validIds.has(k)) filtered[k] = v;
      }
      const restoredCount = Object.keys(filtered).length;
      if (restoredCount > 0) {
        setAnswers((prev) => (Object.keys(prev).length > 0 ? prev : filtered));
        toast.info(`Đã khôi phục bản nháp (${restoredCount} câu đã trả lời).`);
      }
    }

    const chosenMin = isCustomTime
      ? parseInt(customMinutesInput, 10) || 15
      : timeLimitMinutes;

    setTimeLimitMinutes(chosenMin);

    if (chosenMin > 0) {
      setRemainingSeconds(chosenMin * 60);
    } else {
      setRemainingSeconds(0);
      setElapsedSeconds(0);
    }

    setStartedAt(new Date());
    setIsStarted(true);
  };

  // Timer effect
  React.useEffect(() => {
    if (!isStarted) return;

    const timer = setInterval(() => {
      if (timeLimitMinutes > 0) {
        setRemainingSeconds((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setIsTimeOutModalOpen(true);
            return 0;
          }
          return prev - 1;
        });
      } else {
        setElapsedSeconds((prev) => prev + 1);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [isStarted, timeLimitMinutes]);

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleSelectAnswer = (questionId: string, optionId: string) => {
    setAnswers((prev) => {
      if (!optionId) {
        const next = { ...prev };
        delete next[questionId];
        return next;
      }
      return {
        ...prev,
        [questionId]: optionId,
      };
    });
  };

  const handleSelectTfSubitem = (
    questionId: string,
    subId: string,
    isTrue: boolean,
  ) => {
    const currentMap = parseTrueFalseMap(answers[questionId] || "");
    currentMap[subId.toLowerCase()] = isTrue;
    const formatted = formatTrueFalseMap(currentMap);
    setAnswers((prev) => ({
      ...prev,
      [questionId]: formatted,
    }));
  };

  const scrollToQuestion = (idx: number) => {
    setActiveQuestionIndex(idx);
    setIsMobilePaletteOpen(false);
    const el = document.getElementById(`question-card-${idx}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleSubmitQuiz = async () => {
    setIsSubmitting(true);
    setErrorMessage("");

    const answerPayload = Object.entries(answers)
      .filter(([, selected]) => selected.trim().length > 0)
      .map(([qId, selected]) => ({
        questionId: qId,
        selectedAnswer: selected,
      }));

    try {
      const res = await fetch(`/api/libraries/${library.id}/quiz`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: answerPayload,
          startedAt: startedAt.toISOString(),
          guestName: !isLoggedIn
            ? guestName.trim() || "Thí sinh tự do"
            : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Lỗi nộp bài thi.");
      }

      clearQuizDraft(draftKey);
      router.push(`/quiz/results/${data.result.attemptId}`);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Lỗi khi nộp bài thi.";
      setErrorMessage(message);
      setIsSubmitting(false);
      setIsConfirmOpen(false);
      setIsTimeOutModalOpen(false);
    }
  };

  // ==================== SCREEN 1: PRE-EXAM CONFIGURATION ====================
  if (!isStarted) {
    return (
      <div className="mx-auto flex min-h-[85vh] max-w-2xl flex-col justify-center px-4 py-8">
        <div className="rounded-2xl border-3 border-foreground bg-card p-6 sm:p-8 shadow-[6px_6px_0px_hsl(var(--shadow-color))] space-y-6">
          {/* Title & Info */}
          <div className="text-center space-y-2 border-b-2 border-foreground/20 pb-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border-2 border-foreground bg-primary shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
              <GraduationCap className="h-8 w-8 text-black" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
              {library.name}
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-muted-foreground">
              {library.topic ? `Chuyên đề: ${library.topic} • ` : ""}
              Tổng cộng {questions.length} câu hỏi • Thang điểm 10
            </p>
          </div>

          {/* Setting 1: Time Limit (Chỉnh giờ) */}
          <div className="space-y-3">
            <label className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              Thời gian làm bài thi
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { label: "Không giới hạn", val: 0 },
                { label: "15 phút", val: 15 },
                { label: "30 phút", val: 30 },
                { label: "45 phút", val: 45 },
                { label: "60 phút", val: 60 },
                { label: "Tùy chỉnh", val: -1 },
              ].map((item) => {
                const isSelected =
                  item.val === -1
                    ? isCustomTime
                    : !isCustomTime && timeLimitMinutes === item.val;

                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      if (item.val === -1) {
                        setIsCustomTime(true);
                      } else {
                        setIsCustomTime(false);
                        setTimeLimitMinutes(item.val);
                      }
                    }}
                    className={`p-2.5 rounded border-2 border-foreground text-xs font-black transition-all cursor-pointer ${
                      isSelected
                        ? "bg-primary text-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                        : "bg-muted text-foreground hover:bg-accent/40 font-bold"
                    }`}
                  >
                    {item.label}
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
                  onChange={(e) => setCustomMinutesInput(e.target.value)}
                  className="w-24 h-9 border-2 border-foreground font-black text-center"
                />
                <span className="text-xs font-bold">phút</span>
              </div>
            )}

            <p className="text-[11px] font-medium text-muted-foreground">
              {isCustomTime
                ? `Đồng hồ sẽ đếm ngược ${customMinutesInput || 15} phút và tự động nộp bài khi hết giờ.`
                : timeLimitMinutes > 0
                  ? `Đồng hồ sẽ đếm ngược ${timeLimitMinutes} phút và tự động nộp bài khi hết giờ.`
                  : "Thời gian không giới hạn, đồng hồ sẽ đếm xuôi để bạn theo dõi thời lượng làm bài."}
            </p>
          </div>

          {/* Setting 2: Shuffle options (Xáo trộn câu) */}
          <div className="space-y-3 border-t-2 border-foreground/15 pt-5">
            <label className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-2">
              <Shuffle className="h-4 w-4 text-primary" />
              Tùy chọn xáo trộn đề thi
            </label>
            <div className="space-y-2.5">
              <label className="flex items-center gap-3 p-3 rounded-lg border-2 border-foreground bg-muted cursor-pointer hover:bg-accent/20 transition-colors">
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                  className="h-4 w-4 rounded border-2 border-foreground accent-primary"
                />
                <div>
                  <span className="text-xs sm:text-sm font-black block">
                    Xáo trộn thứ tự câu hỏi
                  </span>
                  <span className="text-[11px] text-muted-foreground font-medium">
                    Thứ tự các câu hỏi sẽ được đảo ngẫu nhiên trong mỗi lượt làm
                    bài.
                  </span>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-lg border-2 border-foreground bg-muted cursor-pointer hover:bg-accent/20 transition-colors">
                <input
                  type="checkbox"
                  checked={shuffleOptions}
                  onChange={(e) => setShuffleOptions(e.target.checked)}
                  className="h-4 w-4 rounded border-2 border-foreground accent-primary"
                />
                <div>
                  <span className="text-xs sm:text-sm font-black block">
                    Xáo trộn thứ tự đáp án (A, B, C, D)
                  </span>
                  <span className="text-[11px] text-muted-foreground font-medium">
                    Vị trí các lựa chọn trong từng câu trắc nghiệm sẽ được đảo
                    ngẫu nhiên.
                  </span>
                </div>
              </label>
            </div>
          </div>

          {/* Guest Name Input */}
          {!isLoggedIn && (
            <div className="space-y-2 rounded-xl border-2 border-foreground bg-primary/10 p-4 shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
              <label className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
                <User className="h-4 w-4 text-primary" />
                Họ và tên thí sinh (hoặc biệt danh)
              </label>
              <Input
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Ví dụ: Nguyễn Văn A"
                className="border-2 border-foreground bg-background font-bold text-sm"
              />
              <p className="text-[11px] text-muted-foreground font-medium">
                Bạn đang làm bài dưới dạng thí sinh tự do (không cần đăng nhập).
                Kết quả sẽ hiển thị ngay khi nộp bài.
              </p>
            </div>
          )}

          {/* Actions: Start & Cancel */}
          <div className="border-t-2 border-foreground/15 pt-5 flex flex-col sm:flex-row items-center gap-3">
            <Button
              asChild
              variant="outline"
              className="w-full sm:w-auto border-2 border-foreground font-bold"
            >
              <Link href={isLoggedIn ? `/library/${library.id}` : "/explore"}>
                <ArrowLeft className="mr-1.5 h-4 w-4" />{" "}
                {isLoggedIn ? "Quay lại thư viện" : "Khám phá đề thi"}
              </Link>
            </Button>
            <Button
              type="button"
              onClick={handleStartExam}
              className="w-full sm:flex-1 bg-primary text-black font-black uppercase border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 py-5 text-sm"
            >
              <Play className="mr-2 h-4 w-4 fill-current" />
              Bắt đầu làm bài thi
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== SCREEN 2: ACTIVE EXAM ====================
  const isTimeUrgent = timeLimitMinutes > 0 && remainingSeconds <= 300;

  return (
    <div className="mx-auto min-h-screen max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Breadcrumb & Exit Header */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b-3 border-foreground pb-4">
        <div className="flex items-center gap-3">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent"
          >
            <Link href={isLoggedIn ? `/library/${library.id}` : "/explore"}>
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Thoát bài thi
            </Link>
          </Button>
          <div>
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight line-clamp-1">
              {library.name}
            </h1>
            {library.topic && (
              <p className="text-xs font-semibold text-muted-foreground">
                Chuyên đề: {library.topic}
              </p>
            )}
          </div>
        </div>

        {/* Live Timer Pill & Mobile Palette Trigger */}
        <div className="flex items-center gap-2">
          <div
            className={`flex items-center gap-2 border-2 border-foreground px-3.5 py-1.5 shadow-[2px_2px_0px_hsl(var(--shadow-color))] ${
              isTimeUrgent
                ? "bg-destructive/20 text-destructive animate-pulse"
                : "bg-card"
            }`}
          >
            <Clock
              className={`h-4 w-4 ${isTimeUrgent ? "text-destructive" : "text-primary"}`}
            />
            <span className="text-xs font-bold uppercase">
              {timeLimitMinutes > 0 ? "Còn lại:" : "Thời gian:"}
            </span>
            <span className="font-mono text-sm sm:text-base font-black">
              {timeLimitMinutes > 0
                ? formatTimer(remainingSeconds)
                : formatTimer(elapsedSeconds)}
            </span>
          </div>

          <Button
            type="button"
            onClick={() => setIsMobilePaletteOpen(true)}
            className="lg:hidden h-9 border-2 border-foreground bg-primary text-black font-black text-xs px-2.5 shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
          >
            <ListChecks className="mr-1 h-3.5 w-3.5" />
            {answeredCount}/{totalQuestions}
          </Button>
        </div>
      </header>

      {/* Main 2-Column Layout (Sidebar left + Exam Paper right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* ==================== LEFT COLUMN: QUESTION PALETTE ==================== */}
        <aside className="hidden lg:block lg:col-span-4 xl:col-span-4 sticky top-6 z-10 space-y-4">
          <div className="rounded-xl border-3 border-foreground bg-card p-5 shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
            <div className="flex items-center justify-between border-b-2 border-foreground/20 pb-3 mb-4">
              <span className="text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                <ListChecks className="h-4 w-4 text-primary" />
                Bảng điều hướng câu hỏi
              </span>
              <span className="rounded border border-foreground bg-primary/20 px-2 py-0.5 text-xs font-black">
                {answeredCount}/{totalQuestions}
              </span>
            </div>

            {/* 5-Column Question Grid */}
            <div className="grid grid-cols-5 gap-2 max-h-[380px] overflow-y-auto pr-1">
              {activeQuestions.map((q, idx) => {
                const isAnswered = !!answers[q.id];
                const isActive = activeQuestionIndex === idx;

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => scrollToQuestion(idx)}
                    className={`h-10 w-full rounded border-2 border-foreground font-black text-xs transition-all flex items-center justify-center cursor-pointer ${
                      isActive
                        ? "ring-2 ring-primary ring-offset-2 scale-105 z-10"
                        : ""
                    } ${
                      isAnswered
                        ? "bg-primary text-black font-black shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                        : "bg-background text-foreground hover:bg-muted font-bold"
                    }`}
                    title={`Câu ${idx + 1}: ${isAnswered ? "Đã chọn đáp án" : "Chưa trả lời"}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            {/* Progress bar */}
            <div className="mt-5 space-y-2 border-t-2 border-foreground/20 pt-4">
              <div className="flex justify-between text-xs font-bold text-muted-foreground">
                <span>Tiến độ hoàn thành</span>
                <span>{progressPercent}%</span>
              </div>
              <Progress
                value={progressPercent}
                className="h-2.5 border-2 border-foreground"
              />
            </div>

            {/* Legend / Status Note */}
            <div className="mt-4 flex items-center justify-between text-[11px] font-bold text-muted-foreground pt-3 border-t border-foreground/15">
              <div className="flex items-center gap-1.5">
                <div className="h-3.5 w-3.5 rounded border border-foreground bg-primary" />
                <span>Đã làm ({answeredCount})</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-3.5 w-3.5 rounded border border-foreground bg-background" />
                <span>Chưa làm ({totalQuestions - answeredCount})</span>
              </div>
            </div>

            {/* Submit Button in Sidebar */}
            <div className="mt-5 pt-2">
              <Button
                type="button"
                onClick={() => setIsConfirmOpen(true)}
                className="w-full bg-primary text-black font-black uppercase border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 py-5 text-sm"
              >
                <Send className="mr-2 h-4 w-4" />
                Nộp bài ({answeredCount}/{totalQuestions})
              </Button>
            </div>
          </div>
        </aside>

        {/* ==================== RIGHT COLUMN: CONTINUOUS EXAM PAPER ==================== */}
        <main className="lg:col-span-8 xl:col-span-8 space-y-6">
          {/* Top Info Banner */}
          <div className="rounded-lg border-2 border-foreground bg-card p-4 shadow-[3px_3px_0px_hsl(var(--shadow-color))] flex items-start gap-3.5">
            <Info className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm font-medium leading-relaxed">
              <strong>Điều kiện làm bài:</strong> Bài thi ghi nhận kết quả tự
              động khi bạn nộp bài. Hãy tích chọn câu trả lời chính xác nhất cho
              từng câu hỏi. Bạn có thể sử dụng bảng câu hỏi bên trái để di
              chuyển nhanh.
            </div>
          </div>

          {/* Exam Section Title Header */}
          <div className="border-b-3 border-foreground pb-4">
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
              Phần trắc nghiệm
            </h2>
            <p className="mt-1 text-xs sm:text-sm font-semibold text-muted-foreground">
              {library.name} • Tổng cộng {totalQuestions} câu hỏi • Thang điểm
              10
            </p>
          </div>

          {/* Error Message if any */}
          {errorMessage && (
            <div className="border-3 border-destructive bg-destructive/10 p-4 font-bold text-destructive shadow-[3px_3px_0px_hsl(var(--shadow-color))]">
              {errorMessage}
            </div>
          )}

          {/* Continuous Questions List */}
          <div className="space-y-8">
            {activeQuestions.map((q, idx) => {
              const selectedOptId = answers[q.id];

              return (
                <article
                  key={q.id}
                  id={`question-card-${idx}`}
                  className="scroll-mt-6 rounded-xl border-3 border-foreground bg-card p-6 sm:p-7 shadow-[4px_4px_0px_hsl(var(--shadow-color))] space-y-4"
                >
                  {/* Question Header & Meta */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-foreground/15 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-lg uppercase tracking-tight">
                          Câu hỏi #{idx + 1}
                        </span>
                        <span className="text-xs font-mono font-bold text-muted-foreground">
                          #{q.id.slice(-6)}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-muted-foreground mt-0.5">
                        {q.points ?? 1.0} điểm (tích lũy điểm vào kết quả bài
                        thi)
                      </p>
                    </div>

                    <Badge
                      variant="outline"
                      className="border-2 border-foreground font-bold text-xs"
                    >
                      {q.type === "SHORT_ANSWER"
                        ? "Điền đáp án ngắn"
                        : q.type === "FILL_IN_BLANK"
                          ? "Điền ô trống"
                          : q.type === "DRAG_AND_DROP"
                            ? "Kéo thả"
                            : q.type === "TRUE_FALSE"
                              ? "Đúng / Sai"
                              : "Trắc nghiệm"}
                    </Badge>
                  </div>

                  {/* Question Body Text */}
                  {q.type === "FILL_IN_BLANK" ? (
                    <InlineBlankQuestion
                      text={q.text}
                      mode="take"
                      value={answers[q.id] || ""}
                      onChange={(val) => handleSelectAnswer(q.id, val)}
                      className="text-foreground"
                    />
                  ) : q.type === "DRAG_AND_DROP" ? (
                    <DragDropQuestion
                      text={q.text}
                      options={q.options}
                      mode="take"
                      value={answers[q.id] || ""}
                      onChange={(val) => handleSelectAnswer(q.id, val)}
                      className="text-foreground"
                    />
                  ) : (
                    <div className="text-base sm:text-lg font-bold leading-relaxed text-foreground">
                      <MathText content={q.text} />
                    </div>
                  )}

                  {q.imageUrl && (
                    <div className="my-2">
                      <ImageLightbox src={q.imageUrl} alt={q.text} />
                    </div>
                  )}

                  {/* Instruction */}
                  <p className="text-xs font-semibold italic text-muted-foreground">
                    {q.type === "SHORT_ANSWER"
                      ? "(Nhập trực tiếp câu trả lời của bạn vào ô bên dưới)"
                      : q.type === "FILL_IN_BLANK"
                        ? "(Điền đáp án trực tiếp vào các ô trống được đánh số trong câu)"
                        : q.type === "DRAG_AND_DROP"
                          ? "(Kéo thả thẻ từ ngân hàng bên dưới hoặc bấm chọn thẻ rồi bấm vào ô trống)"
                          : q.type === "TRUE_FALSE" && q.options.length > 2
                            ? "(Với mỗi ý a, b, c, d, hãy chọn Đúng hoặc Sai)"
                            : q.type === "TRUE_FALSE"
                              ? "(Chọn nhận định Đúng hoặc Sai)"
                              : "(Chọn một đáp án đúng)"}
                  </p>

                  {/* Dynamic Options or Input based on Question Type */}
                  {q.type === "FILL_IN_BLANK" ||
                  q.type === "DRAG_AND_DROP" ? null : q.type ===
                    "SHORT_ANSWER" ? (
                    <div className="pt-2">
                      <Input
                        value={answers[q.id] || ""}
                        onChange={(e) =>
                          handleSelectAnswer(q.id, e.target.value)
                        }
                        placeholder="Nhập câu trả lời của bạn vào đây..."
                        className="border-2 border-foreground bg-background font-bold text-base p-4 shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                      />
                    </div>
                  ) : q.type === "TRUE_FALSE" && q.options.length > 2 ? (
                    (() => {
                      const currentTfMap = parseTrueFalseMap(
                        answers[q.id] || "",
                      );
                      return (
                        <div className="space-y-3 pt-1">
                          {q.options.map((opt) => {
                            const subKey = opt.id.toLowerCase();
                            const userChoice = currentTfMap[subKey];

                            return (
                              <div
                                key={opt.id}
                                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 rounded-lg border-2 border-foreground bg-background shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                              >
                                <div className="flex items-start gap-2.5 flex-1">
                                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-foreground bg-foreground text-xs font-black text-background uppercase mt-0.5">
                                    {opt.id}
                                  </span>
                                  <span className="text-sm sm:text-base font-semibold leading-relaxed">
                                    <MathText content={opt.text} />
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                                  <Button
                                    type="button"
                                    size="sm"
                                    onClick={() =>
                                      handleSelectTfSubitem(q.id, opt.id, true)
                                    }
                                    className={`h-9 border-2 border-foreground font-black text-xs uppercase transition-all ${
                                      userChoice === true
                                        ? "bg-emerald-400 text-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                                        : "bg-muted text-foreground hover:bg-emerald-200"
                                    }`}
                                  >
                                    <CheckCircle2 className="mr-1 h-3.5 w-3.5" />{" "}
                                    Đúng
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    onClick={() =>
                                      handleSelectTfSubitem(q.id, opt.id, false)
                                    }
                                    className={`h-9 border-2 border-foreground font-black text-xs uppercase transition-all ${
                                      userChoice === false
                                        ? "bg-rose-400 text-white shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                                        : "bg-muted text-foreground hover:bg-rose-200"
                                    }`}
                                  >
                                    <XCircle className="mr-1 h-3.5 w-3.5" /> Sai
                                  </Button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()
                  ) : (
                    <div className="space-y-3 pt-1">
                      {q.options.map((opt) => {
                        const isSelected = selectedOptId === opt.id;

                        return (
                          <div
                            key={opt.id}
                            onClick={() => handleSelectAnswer(q.id, opt.id)}
                            className={`flex items-start gap-3.5 p-3.5 sm:p-4 rounded-lg border-2 border-foreground transition-all cursor-pointer ${
                              isSelected
                                ? "bg-primary/20 border-foreground font-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                                : "bg-background hover:bg-muted font-semibold"
                            }`}
                          >
                            {/* Radio Round Icon */}
                            <div
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-foreground mt-0.5 transition-all ${
                                isSelected
                                  ? "bg-foreground text-background"
                                  : "bg-background"
                              }`}
                            >
                              {isSelected && (
                                <div className="h-2 w-2 rounded-full bg-background" />
                              )}
                            </div>

                            {/* Option Badge */}
                            <span
                              className={`flex min-w-6 h-6 px-1.5 shrink-0 items-center justify-center rounded border border-foreground text-xs font-black uppercase ${
                                isSelected
                                  ? "bg-foreground text-background"
                                  : "bg-muted text-foreground"
                              }`}
                            >
                              {q.type === "TRUE_FALSE"
                                ? opt.id.toLowerCase() === "true" ||
                                  opt.id.toLowerCase() === "đúng"
                                  ? "Đ"
                                  : "S"
                                : opt.id}
                            </span>

                            {/* Option Text */}
                            <span className="text-sm sm:text-base leading-relaxed flex-1">
                              <MathText content={opt.text} />
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {/* Bottom Submit Action Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t-3 border-foreground pt-6 pb-12">
            <div className="text-sm font-bold text-muted-foreground">
              Đã hoàn thành <strong>{answeredCount}</strong> /{" "}
              <strong>{totalQuestions}</strong> câu hỏi
            </div>

            <Button
              type="button"
              onClick={() => setIsConfirmOpen(true)}
              className="w-full sm:w-auto bg-primary text-black font-black uppercase border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 px-8 py-5 text-sm"
            >
              <Send className="mr-2 h-4 w-4" />
              Nộp bài thi ngay
            </Button>
          </div>
        </main>
      </div>

      {/* Mobile Question Palette Dialog */}
      <Dialog open={isMobilePaletteOpen} onOpenChange={setIsMobilePaletteOpen}>
        <DialogContent className="max-w-sm border-3 border-foreground bg-card shadow-[5px_5px_0px_hsl(var(--shadow-color))] p-5">
          <DialogHeader className="border-b-2 border-foreground/20 pb-3 text-left">
            <div className="flex items-center justify-between">
              <DialogTitle className="text-base font-black uppercase flex items-center gap-1.5">
                <ListChecks className="h-4 w-4 text-primary" />
                Bảng điều hướng câu hỏi
              </DialogTitle>
              <span className="rounded border border-foreground bg-primary px-2 py-0.5 text-xs font-black text-black">
                {answeredCount}/{totalQuestions}
              </span>
            </div>
            <DialogDescription className="text-xs font-semibold text-muted-foreground mt-0.5">
              Chạm vào câu hỏi bất kỳ để nhảy nhanh đến câu đó
            </DialogDescription>
          </DialogHeader>

          {/* 5-col Grid on Mobile */}
          <div className="grid grid-cols-5 gap-2 max-h-[300px] overflow-y-auto py-2 pr-1">
            {activeQuestions.map((q, idx) => {
              const isAnswered = !!answers[q.id];
              const isActive = activeQuestionIndex === idx;

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => scrollToQuestion(idx)}
                  className={`h-10 w-full rounded border-2 border-foreground font-black text-xs transition-all flex items-center justify-center cursor-pointer ${
                    isActive ? "ring-2 ring-primary ring-offset-2" : ""
                  } ${
                    isAnswered
                      ? "bg-primary text-black shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                      : "bg-background text-foreground hover:bg-muted"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <DialogFooter className="border-t-2 border-foreground/15 pt-3 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsMobilePaletteOpen(false)}
              className="flex-1 border-2 border-foreground font-bold"
            >
              Đóng bảng
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setIsMobilePaletteOpen(false);
                setIsConfirmOpen(true);
              }}
              className="flex-1 bg-primary text-black font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            >
              Nộp bài ({answeredCount})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog */}
      <Dialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <DialogContent className="border-3 border-foreground bg-background shadow-[5px_5px_0px_hsl(var(--shadow-color))]">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" />
              Xác nhận nộp bài thi
            </DialogTitle>
            <DialogDescription className="font-medium text-sm pt-2">
              Bạn đã trả lời được <strong>{answeredCount}</strong> /{" "}
              <strong>{totalQuestions}</strong> câu hỏi.
              {answeredCount < totalQuestions && (
                <span className="block mt-2 font-bold text-destructive">
                  Lưu ý: Vẫn còn {totalQuestions - answeredCount} câu chưa trả
                  lời. Các câu chưa chọn đáp án sẽ tính là sai.
                </span>
              )}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:gap-0 mt-4">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setIsConfirmOpen(false)}
              className="border-2 border-foreground font-bold"
            >
              Tiếp tục làm bài
            </Button>
            <Button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmitQuiz}
              className="bg-primary text-black font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            >
              {isSubmitting ? "Đang chấm điểm..." : "Xác nhận nộp bài"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Time Out Alert Dialog */}
      <Dialog open={isTimeOutModalOpen} onOpenChange={setIsTimeOutModalOpen}>
        <DialogContent className="border-3 border-foreground bg-card shadow-[5px_5px_0px_hsl(var(--shadow-color))]">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase flex items-center gap-2 text-destructive">
              <Clock className="h-6 w-6 text-destructive" />
              Đã hết thời gian làm bài!
            </DialogTitle>
            <DialogDescription className="font-medium text-sm pt-2">
              Thời gian quy định cho bài thi đã kết thúc. Hệ thống sẽ tiến hành
              chấm điểm dựa trên các câu trả lời bạn đã chọn (
              <strong>{answeredCount}</strong> /{" "}
              <strong>{totalQuestions}</strong> câu).
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="mt-4">
            <Button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmitQuiz}
              className="w-full bg-primary text-black font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            >
              {isSubmitting
                ? "Đang chấm điểm..."
                : "Nộp bài và xem kết quả ngay"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
