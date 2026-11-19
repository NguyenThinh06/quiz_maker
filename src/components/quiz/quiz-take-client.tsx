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
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { QuizQuestionSafe } from "@/services/quiz.service";

interface QuizTakeClientProps {
  library: {
    id: string;
    name: string;
    topic: string | null;
    description: string | null;
  };
  questions: QuizQuestionSafe[];
  userEmail?: string | null;
}

export function QuizTakeClient({ library, questions }: QuizTakeClientProps) {
  const router = useRouter();
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [activeQuestionIndex, setActiveQuestionIndex] = React.useState<number>(0);
  const [isConfirmOpen, setIsConfirmOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState("");
  const [startedAt] = React.useState<Date>(new Date());
  const [elapsedSeconds, setElapsedSeconds] = React.useState<number>(0);

  const totalQuestions = questions.length;
  const answeredCount = Object.keys(answers).length;
  const progressPercent = Math.round((answeredCount / totalQuestions) * 100);

  // Timer interval
  React.useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleSelectAnswer = (questionId: string, optionId: string) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionId,
    }));
  };

  const scrollToQuestion = (idx: number) => {
    setActiveQuestionIndex(idx);
    const el = document.getElementById(`question-card-${idx}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleSubmitQuiz = async () => {
    setIsSubmitting(true);
    setErrorMessage("");

    const answerPayload = Object.entries(answers).map(([qId, selected]) => ({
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
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Lỗi nộp bài thi.");
      }

      router.push(`/quiz/results/${data.result.attemptId}`);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Lỗi khi nộp bài thi.";
      setErrorMessage(message);
      setIsSubmitting(false);
      setIsConfirmOpen(false);
    }
  };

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
            <Link href={`/library/${library.id}`}>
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

        {/* Live Timer Pill */}
        <div className="flex items-center gap-2 border-2 border-foreground bg-card px-3.5 py-1.5 shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
          <Clock className="h-4 w-4 text-primary" />
          <span className="text-xs font-bold text-muted-foreground uppercase">
            Thời gian:
          </span>
          <span className="font-mono text-sm sm:text-base font-black">
            {formatTimer(elapsedSeconds)}
          </span>
        </div>
      </header>

      {/* Main 2-Column Layout (Sidebar left + Exam Paper right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* ==================== LEFT COLUMN: QUESTION PALETTE ==================== */}
        <aside className="lg:col-span-4 xl:col-span-4 sticky top-6 z-10 space-y-4">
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

            {/* 5-Column Question Grid (Matching reference layout) */}
            <div className="grid grid-cols-5 gap-2 max-h-[380px] overflow-y-auto pr-1">
              {questions.map((q, idx) => {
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
                        ? "bg-primary text-foreground font-black shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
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
                className="w-full bg-primary text-foreground font-black uppercase border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 py-5 text-sm"
              >
                <Send className="mr-2 h-4 w-4" />
                Nộp bài ({answeredCount}/{totalQuestions})
              </Button>
            </div>
          </div>
        </aside>

        {/* ==================== RIGHT COLUMN: CONTINUOUS EXAM PAPER ==================== */}
        <main className="lg:col-span-8 xl:col-span-8 space-y-6">
          {/* Top Info Banner (Matching prerequisite alert in user's image) */}
          <div className="rounded-lg border-2 border-foreground bg-card p-4 shadow-[3px_3px_0px_hsl(var(--shadow-color))] flex items-start gap-3.5">
            <Info className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm font-medium leading-relaxed">
              <strong>Điều kiện làm bài:</strong> Bài thi ghi nhận kết quả tự
              động khi bạn nộp bài. Hãy tích chọn câu trả lời chính xác nhất
              cho từng câu hỏi. Bạn có thể sử dụng bảng câu hỏi bên trái để
              di chuyển nhanh.
            </div>
          </div>

          {/* Exam Section Title Header */}
          <div className="border-b-3 border-foreground pb-4">
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
              Phần trắc nghiệm
            </h2>
            <p className="mt-1 text-xs sm:text-sm font-semibold text-muted-foreground">
              {library.name} • Tổng cộng {totalQuestions} câu hỏi • Thang điểm 10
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
            {questions.map((q, idx) => {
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
                        1.0 điểm (tích lũy điểm vào kết quả bài thi)
                      </p>
                    </div>

                    <Badge
                      variant="outline"
                      className="border-2 border-foreground font-bold text-xs"
                    >
                      {q.type === "TRUE_FALSE" ? "Đúng / Sai" : "Trắc nghiệm"}
                    </Badge>
                  </div>

                  {/* Question Body Text */}
                  <div className="text-base sm:text-lg font-bold leading-relaxed text-foreground">
                    {q.text}
                  </div>

                  {/* Instruction */}
                  <p className="text-xs font-semibold italic text-muted-foreground">
                    {q.type === "TRUE_FALSE"
                      ? "(Chọn nhận định Đúng hoặc Sai)"
                      : "(Chọn một đáp án đúng)"}
                  </p>

                  {/* Options List with clean Radio Circles */}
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
                              : "bg-background hover:bg-muted/70 font-semibold"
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
                            {opt.text}
                          </span>
                        </div>
                      );
                    })}
                  </div>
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
              className="w-full sm:w-auto bg-primary text-foreground font-black uppercase border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 px-8 py-5 text-sm"
            >
              <Send className="mr-2 h-4 w-4" />
              Nộp bài thi ngay
            </Button>
          </div>
        </main>
      </div>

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
              className="bg-primary text-foreground font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            >
              {isSubmitting ? "Đang chấm điểm..." : "Xác nhận nộp bài"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
