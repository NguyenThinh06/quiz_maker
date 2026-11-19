"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Send,
  Check,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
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
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [isConfirmOpen, setIsConfirmOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState("");
  const [startedAt] = React.useState<Date>(new Date());

  const currentQuestion = questions[currentIndex];
  const totalQuestions = questions.length;
  const answeredCount = Object.keys(answers).length;
  const progressPercent = Math.round((answeredCount / totalQuestions) * 100);

  const handleSelectAnswer = (optionId: string) => {
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionId,
    }));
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
    <div className="mx-auto flex min-h-svh max-w-4xl flex-col px-4 py-8 sm:px-6">
      {/* Header bar */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b-3 border-foreground pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            >
              <Link href={`/library/${library.id}`}>
                <ArrowLeft className="mr-1 h-4 w-4" /> Thoát
              </Link>
            </Button>
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight">
              {library.name}
            </h1>
          </div>
          {library.topic && (
            <p className="mt-1 text-xs sm:text-sm font-semibold text-muted-foreground">
              Chủ đề: {library.topic}
            </p>
          )}
        </div>

        <Button
          onClick={() => setIsConfirmOpen(true)}
          className="bg-primary text-foreground font-black uppercase border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
        >
          <Send className="mr-2 h-4 w-4" />
          Nộp bài ({answeredCount}/{totalQuestions})
        </Button>
      </header>

      {/* Progress & Quick Palette */}
      <section className="mb-6 space-y-3">
        <div className="flex items-center justify-between text-xs sm:text-sm font-bold">
          <span>Tiến độ làm bài</span>
          <span>
            {answeredCount}/{totalQuestions} câu ({progressPercent}%)
          </span>
        </div>
        <Progress
          value={progressPercent}
          className="h-3 border-2 border-foreground"
        />

        {/* Question Selector Palette */}
        <div className="flex flex-wrap gap-1.5 pt-2">
          {questions.map((q, idx) => {
            const isAnswered = !!answers[q.id];
            const isCurrent = idx === currentIndex;
            return (
              <button
                key={q.id}
                onClick={() => setCurrentIndex(idx)}
                className={`h-8 w-8 text-xs font-black border-2 border-foreground transition-transform ${
                  isCurrent
                    ? "bg-primary text-foreground ring-2 ring-foreground scale-110 shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                    : isAnswered
                      ? "bg-success/30 text-foreground"
                      : "bg-background text-foreground/80 hover:bg-accent"
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </section>

      {errorMessage && (
        <div className="mb-6 border-3 border-destructive bg-destructive/10 p-4 font-bold text-destructive shadow-[3px_3px_0px_hsl(var(--shadow-color))]">
          {errorMessage}
        </div>
      )}

      {/* Current Question Card */}
      <Card className="border-3 border-foreground bg-card shadow-[5px_5px_0px_hsl(var(--shadow-color))]">
        <CardHeader className="border-b-2 border-foreground pb-4">
          <div className="flex items-center justify-between">
            <span className="bg-primary border-2 border-foreground px-3 py-1 text-sm font-black uppercase">
              Câu {currentIndex + 1} / {totalQuestions}
            </span>
            <Badge
              variant="outline"
              className="border-2 border-foreground font-bold"
            >
              {currentQuestion.type === "TRUE_FALSE"
                ? "Đúng / Sai"
                : "Trắc nghiệm"}
            </Badge>
          </div>
          <CardTitle className="mt-4 text-lg sm:text-xl font-bold leading-relaxed">
            {currentQuestion.text}
          </CardTitle>
        </CardHeader>

        <CardContent className="pt-6 space-y-3">
          {currentQuestion.options.map((opt) => {
            const isSelected = answers[currentQuestion.id] === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectAnswer(opt.id)}
                className={`w-full text-left p-4 border-2 border-foreground flex items-center justify-between transition-all cursor-pointer ${
                  isSelected
                    ? "bg-primary text-foreground font-black shadow-[3px_3px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                    : "bg-background hover:bg-muted font-bold"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex min-w-7 h-7 px-1.5 items-center justify-center border-2 border-foreground text-xs font-black uppercase ${
                      isSelected
                        ? "bg-foreground text-background"
                        : "bg-muted text-foreground"
                    }`}
                  >
                    {currentQuestion.type === "TRUE_FALSE"
                      ? opt.id.toLowerCase() === "true" ||
                        opt.id.toLowerCase() === "đúng"
                        ? "Đ"
                        : "S"
                      : opt.id}
                  </span>
                  <span className="text-sm sm:text-base">{opt.text}</span>
                </div>
                {isSelected && (
                  <Check className="h-5 w-5 text-foreground stroke-[3]" />
                )}
              </button>
            );
          })}
        </CardContent>

        <CardFooter className="flex items-center justify-between border-t-2 border-foreground pt-4">
          <Button
            variant="outline"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((prev) => prev - 1)}
            className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Câu trước
          </Button>

          {currentIndex < totalQuestions - 1 ? (
            <Button
              onClick={() => setCurrentIndex((prev) => prev + 1)}
              className="bg-secondary text-foreground border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            >
              Câu kế tiếp <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          ) : (
            <Button
              onClick={() => setIsConfirmOpen(true)}
              className="bg-primary text-foreground border-2 border-foreground font-black uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))]"
            >
              Xem lại &amp; Nộp bài <CheckCircle className="ml-1.5 h-4 w-4" />
            </Button>
          )}
        </CardFooter>
      </Card>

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
              {isSubmitting ? "Đang chấm điểm..." : "Nộp bài ngay"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
