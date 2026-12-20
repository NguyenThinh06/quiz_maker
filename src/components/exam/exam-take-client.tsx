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
  GraduationCap,
  User,
  Trophy,
  CheckCircle2,
  XCircle,
  Lock,
  ShieldAlert,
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
import { ExamDetailSafe } from "@/services/exam.service";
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

interface ExamTakeClientProps {
  exam: ExamDetailSafe;
  user: {
    id: string;
    name: string | null;
    username: string | null;
    email: string | null;
  } | null;
}

function shuffleArray<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function ExamTakeClient({ exam, user }: ExamTakeClientProps) {
  const router = useRouter();

  // Participant name
  const [guestName, setGuestName] = React.useState<string>(
    user?.username || user?.name || "",
  );
  const [accessCodeInput, setAccessCodeInput] = React.useState<string>("");

  // Exam phase
  const [isStarted, setIsStarted] = React.useState<boolean>(false);
  const [activeQuestions, setActiveQuestions] = React.useState<
    QuizQuestionSafe[]
  >([]);
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [activeQuestionIndex, setActiveQuestionIndex] =
    React.useState<number>(0);

  // Mobile Question Palette Drawer state
  const [isMobilePaletteOpen, setIsMobilePaletteOpen] =
    React.useState<boolean>(false);

  // Dialogs
  const [isConfirmOpen, setIsConfirmOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState("");

  // Timer
  const [startedAt, setStartedAt] = React.useState<Date>(new Date());
  const [remainingSeconds, setRemainingSeconds] = React.useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = React.useState<number>(0);
  const [isTimeOutModalOpen, setIsTimeOutModalOpen] =
    React.useState<boolean>(false);

  // Proctoring telemetry & Tab monitoring state
  const [tabSwitchCount, setTabSwitchCount] = React.useState<number>(0);
  const [tabSwitchLogs, setTabSwitchLogs] = React.useState<
    Array<{ at: string; durationSeconds: number; reason?: string }>
  >([]);
  const [tabWarningModal, setTabWarningModal] = React.useState<{
    isOpen: boolean;
    duration: number;
    count: number;
    isLimitReached?: boolean;
  }>({
    isOpen: false,
    duration: 0,
    count: 0,
  });

  const tabSwitchCountRef = React.useRef(0);
  const tabSwitchLogsRef = React.useRef<
    Array<{ at: string; durationSeconds: number; reason?: string }>
  >([]);
  const isAwayRef = React.useRef(false);
  const leaveTimeRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    tabSwitchCountRef.current = tabSwitchCount;
  }, [tabSwitchCount]);

  React.useEffect(() => {
    tabSwitchLogsRef.current = tabSwitchLogs;
  }, [tabSwitchLogs]);

  const draftKey = `exam-draft:${exam.shareCode}`;

  React.useEffect(() => {
    if (!isStarted) return;
    saveQuizDraft(draftKey, answers);
  }, [answers, draftKey, isStarted]);

  // Initialize and shuffle questions upon starting
  const handleStartExam = () => {
    if (exam.isActive === false) {
      toast.error("Bài kiểm tra này hiện đang đóng nhận bài.");
      return;
    }

    if (!user && !guestName.trim()) {
      toast.error("Vui lòng nhập họ và tên của bạn trước khi làm bài!");
      return;
    }

    if (exam.hasAccessCode && !accessCodeInput.trim()) {
      toast.error(
        "Bài thi yêu cầu mật mã truy cập. Vui lòng nhập mật mã bài thi!",
      );
      return;
    }

    let processed = [...exam.questions];
    if (exam.shuffleQuestions) {
      processed = shuffleArray(processed);
    }
    if (exam.shuffleOptions) {
      processed = processed.map((q) => {
        if (
          q.type === "TRUE_FALSE" ||
          q.type === "SHORT_ANSWER" ||
          q.type === "FILL_IN_BLANK"
        )
          return q;
        return {
          ...q,
          options: shuffleArray(q.options),
        };
      });
    }

    setActiveQuestions(processed);

    const savedDraft = loadQuizDraft(draftKey);
    if (savedDraft) {
      const validIds = new Set(exam.questions.map((q) => q.id));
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

    if (exam.timeLimitMinutes > 0) {
      setRemainingSeconds(exam.timeLimitMinutes * 60);
    } else {
      setRemainingSeconds(0);
      setElapsedSeconds(0);
    }

    setStartedAt(new Date());
    setIsStarted(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Timer effect
  React.useEffect(() => {
    if (!isStarted) return;

    const timer = setInterval(() => {
      if (exam.timeLimitMinutes > 0) {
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
  }, [isStarted, exam.timeLimitMinutes]);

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

  const handleSubmitQuiz = React.useCallback(async () => {
    setIsSubmitting(true);
    setErrorMessage("");

    const answerPayload = Object.entries(answers)
      .filter(([, selected]) => selected.trim().length > 0)
      .map(([qId, selected]) => ({
        questionId: qId,
        selectedAnswer: selected,
      }));

    try {
      const res = await fetch(`/api/exams/share/${exam.shareCode}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: answerPayload,
          startedAt: startedAt.toISOString(),
          guestName: !user ? guestName.trim() || "Thí sinh tự do" : undefined,
          accessCode: exam.hasAccessCode ? accessCodeInput.trim() : undefined,
          tabSwitchCount: tabSwitchCountRef.current,
          tabSwitchLogs: tabSwitchLogsRef.current,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Lỗi nộp bài kiểm tra.");
      }

      clearQuizDraft(draftKey);
      toast.success("Nộp bài thi thành công!");
      router.push(`/quiz/results/${data.result.attemptId}`);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Lỗi khi nộp bài kiểm tra.";
      setErrorMessage(message);
      setIsSubmitting(false);
      setIsConfirmOpen(false);
      setIsTimeOutModalOpen(false);
    }
  }, [
    answers,
    accessCodeInput,
    draftKey,
    exam.hasAccessCode,
    exam.shareCode,
    guestName,
    router,
    startedAt,
    user,
  ]);

  // Tab switch listener when exam is in progress
  React.useEffect(() => {
    if (!isStarted || isSubmitting || !exam.enableTabMonitoring) return;

    const handleLeave = () => {
      if (!isAwayRef.current) {
        isAwayRef.current = true;
        leaveTimeRef.current = Date.now();
      }
    };

    const handleReturn = () => {
      if (isAwayRef.current && leaveTimeRef.current) {
        const awayDuration = Math.round(
          (Date.now() - leaveTimeRef.current) / 1000,
        );
        isAwayRef.current = false;
        leaveTimeRef.current = null;

        // Ignore momentary glipses < 1s
        if (awayDuration >= 1) {
          const newCount = tabSwitchCountRef.current + 1;
          const newEvent = {
            at: new Date().toISOString(),
            durationSeconds: awayDuration,
            reason: "Rời khỏi màn hình bài thi",
          };
          const updatedLogs = [...tabSwitchLogsRef.current, newEvent];

          setTabSwitchCount(newCount);
          setTabSwitchLogs(updatedLogs);

          const maxLimit = exam.maxTabSwitches ?? 0;
          const isLimitReached = maxLimit > 0 && newCount >= maxLimit;

          setTabWarningModal({
            isOpen: true,
            duration: awayDuration,
            count: newCount,
            isLimitReached,
          });

          if (isLimitReached) {
            toast.error(
              `Bạn đã chuyển tab ${newCount}/${maxLimit} lần (vượt quá giới hạn cho phép). Hệ thống đang tự động nộp bài!`,
            );
            setTimeout(() => {
              void handleSubmitQuiz();
            }, 2500);
          }
        }
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        handleLeave();
      } else {
        handleReturn();
      }
    };

    const handleWindowBlur = () => {
      handleLeave();
    };

    const handleWindowFocus = () => {
      handleReturn();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("focus", handleWindowFocus);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, [
    isStarted,
    isSubmitting,
    exam.enableTabMonitoring,
    exam.maxTabSwitches,
    handleSubmitQuiz,
  ]);

  const totalQuestions = isStarted
    ? activeQuestions.length
    : exam.questionCount;
  const answeredCount = Object.keys(answers).length;
  const progressPercent =
    totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;
  const isTimeUrgent = exam.timeLimitMinutes > 0 && remainingSeconds <= 300;

  // ==================== SCREEN 1: PRE-EXAM ENTRY (GUEST & CONFIRM) ====================
  if (!isStarted) {
    return (
      <div className="mx-auto flex min-h-[90vh] max-w-xl flex-col justify-center px-4 py-8">
        <div className="rounded-2xl border-3 border-foreground bg-card p-6 sm:p-8 shadow-[6px_6px_0px_hsl(var(--shadow-color))] space-y-6">
          {/* Header */}
          <div className="text-center space-y-2.5 border-b-2 border-foreground/20 pb-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-foreground bg-primary shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
              <GraduationCap className="h-8 w-8 text-black" />
            </div>

            <Badge
              variant="outline"
              className="border-2 border-foreground bg-primary/20 text-foreground font-black uppercase text-xs"
            >
              Mã đề: #{exam.shareCode}
            </Badge>

            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-foreground">
              {exam.title}
            </h1>

            <p className="text-xs sm:text-sm font-semibold text-muted-foreground">
              Người tạo:{" "}
              <strong>
                {exam.creator.username || exam.creator.name || "Giáo viên"}
              </strong>{" "}
              • Thư viện: {exam.library.name}
            </p>
          </div>

          {/* Exam Specs Info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border-2 border-foreground bg-muted p-3.5 text-center">
              <span className="block text-xs font-bold text-muted-foreground uppercase">
                Số lượng câu hỏi
              </span>
              <span className="text-xl sm:text-2xl font-black text-foreground">
                {exam.questionCount} câu
              </span>
            </div>

            <div className="rounded-lg border-2 border-foreground bg-muted p-3.5 text-center">
              <span className="block text-xs font-bold text-muted-foreground uppercase">
                Thời gian làm bài
              </span>
              <span className="text-xl sm:text-2xl font-black text-foreground">
                {exam.timeLimitMinutes > 0
                  ? `${exam.timeLimitMinutes} phút`
                  : "Tự do"}
              </span>
            </div>
          </div>

          {/* Proctoring Notice on Pre-exam */}
          {exam.enableTabMonitoring && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg border-2 border-destructive/50 bg-destructive/10 text-xs text-foreground">
              <ShieldAlert className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
              <div>
                <span className="font-black text-destructive uppercase block">
                  Quy chế phòng thi: Bật giám sát chuyển tab
                </span>
                <span className="text-[11px] font-medium text-muted-foreground block mt-0.5">
                  Mọi hành vi chuyển tab, thu nhỏ hoặc rời khỏi màn hình bài thi
                  sẽ được hệ thống ghi nhận chi tiết (thời điểm &amp; số giây
                  rời) để giáo viên xét duyệt tính hợp lệ hoặc trừ điểm.
                  {exam.maxTabSwitches && exam.maxTabSwitches > 0
                    ? ` (Giới hạn tối đa: ${exam.maxTabSwitches} lần vi phạm)`
                    : ""}
                </span>
              </div>
            </div>
          )}

          {/* User Status / Guest Name Input */}
          {user ? (
            <div className="flex items-center gap-3 rounded-xl border-2 border-foreground bg-primary/15 p-4 shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-foreground bg-primary shadow-[1px_1px_0px_hsl(var(--shadow-color))]">
                <User className="h-5 w-5 text-black" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[11px] font-black uppercase text-muted-foreground block">
                  Thí sinh làm bài
                </span>
                <span className="text-base font-black text-foreground truncate block">
                  {user.name || user.username || user.email}
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-2 rounded-xl border-2 border-foreground bg-primary/10 p-4 shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
              <label className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
                <User className="h-4 w-4 text-primary" />
                Họ và tên thí sinh làm bài
              </label>
              <Input
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Nhập họ và tên hoặc biệt danh của bạn..."
                required
                className="border-2 border-foreground bg-background font-bold text-sm sm:text-base py-5 shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              />
              <p className="text-[11px] text-muted-foreground font-medium">
                Bạn đang tham gia dưới dạng Thí sinh tự do (không cần tạo tài
                khoản). Điểm và thứ hạng sẽ ghi nhận theo tên này.
              </p>
            </div>
          )}

          {/* Access Code Input if required */}
          {exam.hasAccessCode && (
            <div className="space-y-2 rounded-xl border-2 border-foreground bg-amber-400/15 p-4 shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
              <label className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-amber-500" />
                Mật mã bài kiểm tra
              </label>
              <Input
                type="password"
                value={accessCodeInput}
                onChange={(e) => setAccessCodeInput(e.target.value)}
                placeholder="Nhập mật mã do giáo viên cung cấp..."
                required
                className="border-2 border-foreground bg-background font-bold text-sm sm:text-base py-5 shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              />
              <p className="text-[11px] text-muted-foreground font-medium">
                Bài kiểm tra này yêu cầu mật mã truy cập để tham gia làm bài.
              </p>
            </div>
          )}

          {/* Closed Exam Notice */}
          {exam.isActive === false && (
            <div className="rounded-xl border-2 border-destructive bg-destructive/15 p-4 text-center space-y-1">
              <span className="text-xs font-black uppercase text-destructive block">
                ⛔ Bài kiểm tra đã đóng nhận bài
              </span>
              <p className="text-xs font-medium text-destructive">
                Người ra đề đã tạm dừng nhận bài thi. Bạn không thể làm bài vào
                thời điểm này.
              </p>
            </div>
          )}

          {/* Actions: Start & Ranking */}
          <div className="space-y-3 pt-2">
            <Button
              type="button"
              disabled={exam.isActive === false}
              onClick={handleStartExam}
              className="w-full bg-primary text-black font-black uppercase border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 py-6 text-base disabled:opacity-50"
            >
              <Play className="mr-2 h-5 w-5 fill-current" />
              {exam.isActive === false
                ? "Bài thi đã đóng"
                : "Bắt đầu làm bài thi"}
            </Button>

            <div className="flex items-center justify-between gap-3 pt-1">
              {exam.showRanking !== false ? (
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="flex-1 border-2 border-foreground font-bold text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                >
                  <Link href={`/exam/${exam.shareCode}/ranking`}>
                    <Trophy className="mr-1.5 h-3.5 w-3.5 text-amber-500" />
                    Xem bảng xếp hạng
                  </Link>
                </Button>
              ) : (
                <span className="text-xs font-bold text-muted-foreground italic">
                  🔒 Bảng xếp hạng ẩn bởi người tạo đề
                </span>
              )}

              <Button
                asChild
                variant="ghost"
                size="sm"
                className="text-xs font-bold text-muted-foreground"
              >
                <Link href="/">Trang chủ</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== SCREEN 2: ACTIVE EXAM (OPTIMIZED FOR MOBILE, IPAD & DESKTOP) ====================
  return (
    <div className="min-h-screen bg-background pb-20">
      {/* ==================== STICKY TOP BAR (MOBILE & DESKTOP) ==================== */}
      <header className="sticky top-0 z-30 border-b-3 border-foreground bg-card/95 backdrop-blur px-3 sm:px-6 py-2.5 shadow-[0px_2px_0px_hsl(var(--shadow-color))]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          {/* Left: Exam title & Exit */}
          <div className="flex items-center gap-2 min-w-0">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-9 px-2 sm:px-3 border-2 border-foreground font-bold shrink-0"
              title="Thoát khỏi bài thi"
            >
              <Link href="/">
                <ArrowLeft className="h-4 w-4 sm:mr-1.5" />
                <span className="hidden sm:inline">Thoát</span>
              </Link>
            </Button>

            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-black uppercase tracking-tight text-foreground truncate">
                {exam.title}
              </h1>
              <p className="text-[11px] font-bold text-muted-foreground hidden sm:block truncate">
                Thí sinh: {guestName || "Thí sinh"}
              </p>
            </div>
          </div>

          {/* Right: Timer & Mobile Palette Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Proctoring live indicator */}
            {exam.enableTabMonitoring && (
              <div
                className={`flex items-center gap-1 rounded border-2 border-foreground px-2 py-1 text-xs font-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] ${
                  tabSwitchCount > 0
                    ? "bg-destructive text-white animate-pulse"
                    : "bg-muted text-foreground"
                }`}
                title="Giám sát chuyển tab đang hoạt động"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Rời tab:</span>
                <span>{tabSwitchCount}</span>
                {exam.maxTabSwitches && exam.maxTabSwitches > 0 ? (
                  <span className="text-[10px] opacity-80">
                    /{exam.maxTabSwitches}
                  </span>
                ) : null}
              </div>
            )}

            {/* Live Timer Pill */}
            <div
              className={`flex items-center gap-1.5 rounded border-2 border-foreground px-2.5 sm:px-3 py-1 shadow-[2px_2px_0px_hsl(var(--shadow-color))] ${
                isTimeUrgent
                  ? "bg-destructive/20 text-destructive animate-pulse"
                  : "bg-primary/20 text-foreground"
              }`}
            >
              <Clock
                className={`h-3.5 w-3.5 ${isTimeUrgent ? "text-destructive" : "text-foreground"}`}
              />
              <span className="font-mono text-xs sm:text-sm font-black">
                {exam.timeLimitMinutes > 0
                  ? formatTimer(remainingSeconds)
                  : formatTimer(elapsedSeconds)}
              </span>
            </div>

            {/* Mobile Question Palette Drawer Trigger (hidden on lg) */}
            <Button
              type="button"
              onClick={() => setIsMobilePaletteOpen(true)}
              className="lg:hidden h-9 border-2 border-foreground bg-primary text-black font-black text-xs px-2.5 shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            >
              <ListChecks className="mr-1 h-3.5 w-3.5" />
              {answeredCount}/{totalQuestions}
            </Button>
          </div>
        </div>
      </header>

      {/* ==================== MAIN CONTENT: 2-COL ON DESKTOP, 1-COL ON MOBILE ==================== */}
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 pt-5 sm:pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* ==================== LEFT COLUMN: DESKTOP PALETTE (LG+) ==================== */}
          <aside className="hidden lg:block lg:col-span-4 sticky top-20 z-10 space-y-4">
            <div className="rounded-xl border-3 border-foreground bg-card p-5 shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
              <div className="flex items-center justify-between border-b-2 border-foreground/20 pb-3 mb-4">
                <span className="text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                  <ListChecks className="h-4 w-4 text-primary" />
                  Danh sách câu hỏi
                </span>
                <span className="rounded border border-foreground bg-primary px-2 py-0.5 text-xs font-black text-black">
                  {answeredCount}/{totalQuestions} câu
                </span>
              </div>

              {/* 5-Column Grid */}
              <div className="grid grid-cols-5 gap-2 max-h-[360px] overflow-y-auto pr-1">
                {activeQuestions.map((q, idx) => {
                  const isAnswered = !!answers[q.id];
                  const isActive = activeQuestionIndex === idx;

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => scrollToQuestion(idx)}
                      className={`h-9 w-full rounded border-2 border-foreground font-black text-xs transition-all flex items-center justify-center cursor-pointer ${
                        isActive
                          ? "ring-2 ring-primary ring-offset-2 scale-105 z-10"
                          : ""
                      } ${
                        isAnswered
                          ? "bg-primary text-black font-black shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                          : "bg-background text-foreground hover:bg-muted font-bold"
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Progress bar */}
              <div className="mt-4 space-y-1.5 border-t-2 border-foreground/20 pt-3">
                <div className="flex justify-between text-xs font-bold text-muted-foreground">
                  <span>Tiến độ hoàn thành</span>
                  <span>{progressPercent}%</span>
                </div>
                <Progress
                  value={progressPercent}
                  className="h-2 border-2 border-foreground"
                />
              </div>

              {/* Submit Button */}
              <div className="mt-5">
                <Button
                  type="button"
                  onClick={() => setIsConfirmOpen(true)}
                  className="w-full bg-primary text-black font-black uppercase border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 py-5 text-sm"
                >
                  <Send className="mr-2 h-4 w-4" />
                  Nộp bài thi ({answeredCount}/{totalQuestions})
                </Button>
              </div>
            </div>
          </aside>

          {/* ==================== RIGHT COLUMN: CONTINUOUS QUESTIONS PAPER ==================== */}
          <main className="lg:col-span-8 space-y-5 sm:space-y-6">
            {/* Tip Banner */}
            <div className="rounded-lg border-2 border-foreground bg-card p-3 sm:p-4 shadow-[2px_2px_0px_hsl(var(--shadow-color))] flex items-start gap-3">
              <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm font-medium leading-relaxed">
                Tích chọn câu trả lời đúng cho từng câu hỏi. Bạn có thể thay đổi
                đáp án bất cứ lúc nào trước khi nộp bài.
              </div>
            </div>

            {/* Error Message */}
            {errorMessage && (
              <div className="rounded-lg border-3 border-destructive bg-destructive/10 p-3 sm:p-4 font-bold text-destructive shadow-[3px_3px_0px_hsl(var(--shadow-color))] text-xs sm:text-sm">
                {errorMessage}
              </div>
            )}

            {/* Questions List */}
            <div className="space-y-5 sm:space-y-6">
              {activeQuestions.map((q, idx) => {
                const selectedOptId = answers[q.id];

                return (
                  <article
                    key={q.id}
                    id={`question-card-${idx}`}
                    className="scroll-mt-20 rounded-xl border-3 border-foreground bg-card p-4 sm:p-6 shadow-[4px_4px_0px_hsl(var(--shadow-color))] space-y-3.5"
                  >
                    {/* Question Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-foreground/15 pb-2.5">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-black text-base sm:text-lg uppercase tracking-tight">
                            Câu {idx + 1}
                          </span>
                          <span className="text-[11px] font-mono font-bold text-muted-foreground">
                            / {totalQuestions}
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold text-muted-foreground mt-0.5">
                          {q.points ?? 1.0} điểm
                        </p>
                      </div>

                      <Badge
                        variant="outline"
                        className="border-2 border-foreground font-bold text-[11px]"
                      >
                        {q.type === "SHORT_ANSWER"
                          ? "Điền đáp án"
                          : q.type === "FILL_IN_BLANK"
                            ? "Điền ô trống"
                            : q.type === "DRAG_AND_DROP"
                              ? "Kéo thả"
                              : q.type === "TRUE_FALSE"
                                ? "Đúng / Sai"
                                : "Trắc nghiệm"}
                      </Badge>
                    </div>

                    {/* Question Text */}
                    {q.type === "FILL_IN_BLANK" ? (
                      <InlineBlankQuestion
                        text={q.text}
                        mode="take"
                        value={answers[q.id] || ""}
                        onChange={(val) => handleSelectAnswer(q.id, val)}
                        className="text-sm sm:text-base text-foreground"
                      />
                    ) : q.type === "DRAG_AND_DROP" ? (
                      <DragDropQuestion
                        text={q.text}
                        options={q.options}
                        mode="take"
                        value={answers[q.id] || ""}
                        onChange={(val) => handleSelectAnswer(q.id, val)}
                        className="text-sm sm:text-base text-foreground"
                      />
                    ) : (
                      <div className="text-sm sm:text-base font-bold leading-relaxed text-foreground break-words">
                        <MathText content={q.text} />
                      </div>
                    )}

                    {q.imageUrl && (
                      <div className="my-2">
                        <ImageLightbox src={q.imageUrl} alt={q.text} />
                      </div>
                    )}

                    {/* Instruction */}
                    <p className="text-[11px] font-semibold italic text-muted-foreground">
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

                    {/* Options list / Input */}
                    {q.type === "FILL_IN_BLANK" ||
                    q.type === "DRAG_AND_DROP" ? null : q.type ===
                      "SHORT_ANSWER" ? (
                      <div className="pt-1">
                        <Input
                          value={answers[q.id] || ""}
                          onChange={(e) =>
                            handleSelectAnswer(q.id, e.target.value)
                          }
                          placeholder="Nhập câu trả lời của bạn vào đây..."
                          className="border-2 border-foreground bg-background font-bold text-sm sm:text-base p-3.5 shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                        />
                      </div>
                    ) : q.type === "TRUE_FALSE" && q.options.length > 2 ? (
                      (() => {
                        const currentTfMap = parseTrueFalseMap(
                          answers[q.id] || "",
                        );
                        return (
                          <div className="space-y-2.5 pt-1">
                            {q.options.map((opt) => {
                              const subKey = opt.id.toLowerCase();
                              const userChoice = currentTfMap[subKey];

                              return (
                                <div
                                  key={opt.id}
                                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 sm:p-3.5 rounded-lg border-2 border-foreground bg-background shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                                >
                                  <div className="flex items-start gap-2 flex-1">
                                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-foreground bg-foreground text-[11px] font-black text-background uppercase mt-0.5">
                                      {opt.id}
                                    </span>
                                    <span className="text-xs sm:text-sm font-semibold leading-relaxed">
                                      <MathText content={opt.text} />
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                                    <Button
                                      type="button"
                                      size="sm"
                                      onClick={() =>
                                        handleSelectTfSubitem(
                                          q.id,
                                          opt.id,
                                          true,
                                        )
                                      }
                                      className={`h-8 border-2 border-foreground font-black text-xs uppercase transition-all ${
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
                                        handleSelectTfSubitem(
                                          q.id,
                                          opt.id,
                                          false,
                                        )
                                      }
                                      className={`h-8 border-2 border-foreground font-black text-xs uppercase transition-all ${
                                        userChoice === false
                                          ? "bg-rose-400 text-white shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                                          : "bg-muted text-foreground hover:bg-rose-200"
                                      }`}
                                    >
                                      <XCircle className="mr-1 h-3.5 w-3.5" />{" "}
                                      Sai
                                    </Button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()
                    ) : (
                      <div className="space-y-2.5 pt-1">
                        {q.options.map((opt) => {
                          const isSelected = selectedOptId === opt.id;

                          return (
                            <div
                              key={opt.id}
                              onClick={() => handleSelectAnswer(q.id, opt.id)}
                              className={`flex items-start gap-3 p-3 sm:p-4 rounded-lg border-2 border-foreground transition-all cursor-pointer select-none active:scale-[0.99] ${
                                isSelected
                                  ? "bg-primary/20 border-foreground font-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                                  : "bg-background hover:bg-muted font-medium"
                              }`}
                            >
                              {/* Radio Circle */}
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

                              {/* Option Label (A, B, C, D) */}
                              <span
                                className={`flex min-w-5 h-5 px-1 shrink-0 items-center justify-center rounded border border-foreground text-[11px] font-black uppercase ${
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
                              <span className="text-xs sm:text-sm leading-relaxed flex-1 break-words">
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

            {/* Bottom Submit Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t-3 border-foreground pt-5 pb-10">
              <div className="text-xs sm:text-sm font-bold text-muted-foreground text-center sm:text-left">
                Đã hoàn thành <strong>{answeredCount}</strong> /{" "}
                <strong>{totalQuestions}</strong> câu hỏi ({progressPercent}%)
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
      </div>

      {/* ==================== MOBILE QUESTION PALETTE DRAWER (MODAL) ==================== */}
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

      {/* ==================== CONFIRMATION DIALOG ==================== */}
      <Dialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <DialogContent className="border-3 border-foreground bg-background shadow-[5px_5px_0px_hsl(var(--shadow-color))] max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-black uppercase flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" />
              Xác nhận nộp bài thi
            </DialogTitle>
            <DialogDescription className="font-medium text-xs sm:text-sm pt-2">
              Bạn đã trả lời được <strong>{answeredCount}</strong> /{" "}
              <strong>{totalQuestions}</strong> câu hỏi.
              {answeredCount < totalQuestions && (
                <span className="block mt-2 font-bold text-destructive">
                  ⚠️ Lưu ý: Vẫn còn {totalQuestions - answeredCount} câu chưa
                  chọn đáp án. Các câu chưa làm sẽ bị tính là sai.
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
              Tiếp tục làm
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

      {/* ==================== TIMEOUT DIALOG ==================== */}
      <Dialog open={isTimeOutModalOpen} onOpenChange={setIsTimeOutModalOpen}>
        <DialogContent className="border-3 border-foreground bg-card shadow-[5px_5px_0px_hsl(var(--shadow-color))] max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-black uppercase flex items-center gap-2 text-destructive">
              <Clock className="h-5 w-5 text-destructive" />
              Đã hết thời gian làm bài!
            </DialogTitle>
            <DialogDescription className="font-medium text-xs sm:text-sm pt-2">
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

      {/* ==================== TAB SWITCH WARNING MODAL ==================== */}
      <Dialog
        open={tabWarningModal.isOpen}
        onOpenChange={(open) =>
          setTabWarningModal((prev) => ({ ...prev, isOpen: open }))
        }
      >
        <DialogContent className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-black uppercase flex items-center gap-2 text-destructive">
              <ShieldAlert className="h-6 w-6 text-destructive animate-bounce" />
              Cảnh báo: Phát hiện rời màn hình bài thi!
            </DialogTitle>
            <DialogDescription className="font-medium text-xs sm:text-sm pt-2 text-foreground space-y-2">
              <span className="block">
                Hệ thống ghi nhận bạn vừa rời khỏi màn hình bài thi trong{" "}
                <strong className="text-destructive font-black">
                  {tabWarningModal.duration} giây
                </strong>{" "}
                (Vi phạm lần thứ{" "}
                <strong className="text-destructive font-black">
                  {tabWarningModal.count}
                </strong>
                ).
              </span>
              <span className="block text-muted-foreground text-xs">
                Toàn bộ nhật ký mốc thời gian chuyển tab được lưu lại và gửi tới
                giáo viên để đánh giá tính hợp lệ hoặc trừ điểm bài thi của bạn.
              </span>
              {tabWarningModal.isLimitReached && (
                <span className="block p-2 rounded bg-destructive/15 border border-destructive font-black text-destructive text-xs">
                  ⛔ BẠN ĐÃ ĐẠT GIỚI HẠN CHUYỂN TAB TỐI ĐA (
                  {exam.maxTabSwitches} LẦN)! HỆ THỐNG ĐANG TỰ ĐỘNG THU BÀI...
                </span>
              )}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="mt-3">
            <Button
              type="button"
              disabled={tabWarningModal.isLimitReached}
              onClick={() =>
                setTabWarningModal((prev) => ({ ...prev, isOpen: false }))
              }
              className="w-full bg-primary text-black font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            >
              Tôi đã hiểu và tiếp tục làm bài
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
