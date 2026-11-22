"use client";

import * as React from "react";
import Link from "next/link";
import {
  Trophy,
  Medal,
  Clock,
  CheckCircle2,
  Users,
  Play,
  Share2,
  Check,
  ArrowLeft,
  Calendar,
  Eye,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { ExamRankingResult } from "@/services/exam.service";
import { AttemptDetailResult } from "@/services/results.service";
import { ImageLightbox } from "@/components/ui/image-lightbox";
import { MathText } from "@/components/math/math-text";
import { toast } from "sonner";

interface ExamRankingClientProps {
  initialData: ExamRankingResult;
  currentUserId?: string | null;
  isCreator?: boolean;
}

export function ExamRankingClient({
  initialData,
  currentUserId,
  isCreator = false,
}: ExamRankingClientProps) {
  const { exam, stats, rankings } = initialData;
  const [isCopied, setIsCopied] = React.useState<boolean>(false);

  // Student Attempt Detail Modal state
  const [selectedAttemptId, setSelectedAttemptId] = React.useState<
    string | null
  >(null);
  const [selectedStudentName, setSelectedStudentName] =
    React.useState<string>("");
  const [isModalOpen, setIsModalOpen] = React.useState<boolean>(false);
  const [isLoadingAttempt, setIsLoadingAttempt] =
    React.useState<boolean>(false);
  const [attemptError, setAttemptError] = React.useState<string>("");
  const [attemptData, setAttemptData] =
    React.useState<AttemptDetailResult | null>(null);
  const [modalFilter, setModalFilter] = React.useState<
    "all" | "wrong" | "correct"
  >("all");

  const handleOpenAttemptModal = async (
    attemptId: string,
    studentName: string,
  ) => {
    setSelectedAttemptId(attemptId);
    setSelectedStudentName(studentName);
    setIsModalOpen(true);
    setIsLoadingAttempt(true);
    setAttemptError("");
    setAttemptData(null);
    setModalFilter("all");

    try {
      const res = await fetch(`/api/attempts/${attemptId}`);
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || "Không thể tải chi tiết bài làm.");
      }
      const data: AttemptDetailResult = await res.json();
      setAttemptData(data);
    } catch (err: unknown) {
      setAttemptError(
        err instanceof Error
          ? err.message
          : "Đã có lỗi xảy ra khi tải bài làm.",
      );
    } finally {
      setIsLoadingAttempt(false);
    }
  };

  const formatDuration = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}p ${secs}s`;
  };

  const handleCopyLink = async () => {
    try {
      const url = `${window.location.origin}/exam/${exam.shareCode}`;
      await navigator.clipboard.writeText(url);
      setIsCopied(true);
      toast.success("Đã sao chép liên kết vào bộ nhớ tạm!");
      setTimeout(() => setIsCopied(false), 2500);
    } catch {
      toast.error("Không thể sao chép liên kết.");
    }
  };

  const top1 = rankings[0];
  const top2 = rankings[1];
  const top3 = rankings[2];

  return (
    <div className="mx-auto min-h-screen max-w-5xl px-3 sm:px-6 py-8">
      {/* Top Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b-3 border-foreground pb-4">
        <Button
          asChild
          variant="outline"
          size="sm"
          className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
        >
          <Link href="/">
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Quay lại trang chủ
          </Link>
        </Button>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopyLink}
            className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
          >
            {isCopied ? (
              <>
                <Check className="mr-1.5 h-3.5 w-3.5 text-success" /> Đã chép
              </>
            ) : (
              <>
                <Share2 className="mr-1.5 h-3.5 w-3.5" /> Chia sẻ link
              </>
            )}
          </Button>

          <Button
            asChild
            size="sm"
            className="bg-primary text-black font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
          >
            <Link href={`/exam/${exam.shareCode}`}>
              <Play className="mr-1.5 h-3.5 w-3.5 fill-current" /> Tham gia
            </Link>
          </Button>
        </div>
      </div>

      {/* Teacher banner */}
      {isCreator && (
        <div className="mb-6 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl border-3 border-foreground bg-amber-400/25 p-4 shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
          <div className="flex items-center gap-3">
            <span className="text-2xl">👨‍🏫</span>
            <div>
              <h3 className="font-black uppercase tracking-tight text-foreground text-sm sm:text-base">
                Quyền hạn: Người tạo bài kiểm tra (Giáo viên)
              </h3>
              <p className="text-xs font-semibold text-muted-foreground">
                Bạn có thể bấm <strong>&ldquo;Xem bài làm&rdquo;</strong> ở bất
                kỳ học sinh nào bên dưới để kiểm tra chi tiết câu đúng, câu sai
                và bài nộp của học sinh.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Title Banner */}
      <div className="rounded-2xl border-3 border-foreground bg-card p-6 sm:p-8 shadow-[6px_6px_0px_hsl(var(--shadow-color))] text-center space-y-3 mb-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-foreground bg-primary shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
          <Trophy className="h-8 w-8 text-black" />
        </div>

        <Badge
          variant="outline"
          className="border-2 border-foreground bg-primary/20 text-foreground font-black uppercase text-xs"
        >
          Bảng xếp hạng trực tuyến • #{exam.shareCode}
        </Badge>

        <h1 className="text-2xl sm:text-4xl font-black uppercase tracking-tight text-foreground">
          {exam.title}
        </h1>

        <p className="text-xs sm:text-sm font-semibold text-muted-foreground">
          Người tạo: <strong>{exam.creatorName}</strong> • {exam.questionCount}{" "}
          câu hỏi • Thời gian:{" "}
          {exam.timeLimitMinutes > 0
            ? `${exam.timeLimitMinutes} phút`
            : "Tự do"}
        </p>

        {/* Stats 3-Boxes */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4 pt-4 max-w-xl mx-auto">
          <div className="rounded-xl border-2 border-foreground bg-muted p-3 text-center">
            <span className="block text-[11px] font-bold text-muted-foreground uppercase flex items-center justify-center gap-1">
              <Users className="h-3 w-3" /> Lượt thi
            </span>
            <span className="text-lg sm:text-2xl font-black text-foreground">
              {stats.totalAttempts}
            </span>
          </div>

          <div className="rounded-xl border-2 border-foreground bg-primary/20 p-3 text-center">
            <span className="block text-[11px] font-bold text-foreground/80 uppercase flex items-center justify-center gap-1">
              <Trophy className="h-3 w-3" /> Điểm cao nhất
            </span>
            <span className="text-lg sm:text-2xl font-black text-foreground">
              {stats.highestScore}
            </span>
          </div>

          <div className="rounded-xl border-2 border-foreground bg-muted p-3 text-center">
            <span className="block text-[11px] font-bold text-muted-foreground uppercase flex items-center justify-center gap-1">
              <CheckCircle2 className="h-3 w-3" /> Điểm TB
            </span>
            <span className="text-lg sm:text-2xl font-black text-foreground">
              {stats.averageScore}
            </span>
          </div>
        </div>
      </div>

      {/* TOP 3 PODIUM (NẾU CÓ ÍT NHẤT 1 LƯỢT LÀM BÀI) */}
      {rankings.length > 0 && (
        <div className="mb-8 space-y-4">
          <h2 className="text-lg font-black uppercase tracking-wider text-foreground flex items-center gap-2">
            <Medal className="h-5 w-5 text-amber-500" />
            Top thí sinh xuất sắc nhất
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            {/* Top 2: Bạc */}
            {top2 && (
              <div className="order-2 md:order-1 rounded-xl border-3 border-foreground bg-slate-100 dark:bg-slate-900 p-5 shadow-[4px_4px_0px_hsl(var(--shadow-color))] text-center space-y-2">
                <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border-2 border-foreground bg-slate-300 font-black text-black text-sm">
                  #2
                </span>
                <h3 className="font-black text-base truncate">
                  {top2.participantName}
                </h3>
                <div className="text-2xl font-black text-foreground">
                  {top2.score}{" "}
                  <span className="text-xs font-semibold text-muted-foreground">
                    điểm
                  </span>
                </div>
                <p className="text-[11px] font-semibold text-muted-foreground">
                  Đúng {top2.correctCount}/{top2.totalQuestions} •{" "}
                  {formatDuration(top2.durationSeconds)}
                </p>
                {(isCreator ||
                  (currentUserId && currentUserId === top2.userId)) && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      handleOpenAttemptModal(
                        top2.attemptId,
                        top2.participantName,
                      )
                    }
                    className="w-full mt-2 border-2 border-foreground font-black text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))] bg-card hover:bg-accent/40 cursor-pointer"
                  >
                    <Eye className="mr-1.5 h-3.5 w-3.5" /> Xem bài làm
                  </Button>
                )}
              </div>
            )}

            {/* Top 1: Vàng */}
            {top1 && (
              <div className="order-1 md:order-2 rounded-xl border-3 border-foreground bg-primary p-6 shadow-[5px_5px_0px_hsl(var(--shadow-color))] text-center space-y-2 relative -translate-y-2">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="rounded-full border-2 border-foreground bg-amber-400 px-3 py-0.5 text-xs font-black uppercase text-black flex items-center gap-1 shadow-[2px_2px_0px_#000]">
                    👑 Quán quân
                  </span>
                </div>
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-foreground bg-amber-300 font-black text-black text-lg">
                  #1
                </span>
                <h3 className="font-black text-lg text-black truncate">
                  {top1.participantName}
                </h3>
                <div className="text-3xl font-black text-black">
                  {top1.score}{" "}
                  <span className="text-xs font-bold uppercase">điểm</span>
                </div>
                <p className="text-xs font-bold text-black/80">
                  Đúng {top1.correctCount}/{top1.totalQuestions} câu •{" "}
                  {formatDuration(top1.durationSeconds)}
                </p>
                {(isCreator ||
                  (currentUserId && currentUserId === top1.userId)) && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() =>
                      handleOpenAttemptModal(
                        top1.attemptId,
                        top1.participantName,
                      )
                    }
                    className="w-full mt-2 border-2 border-foreground bg-card text-foreground font-black text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-card/90 cursor-pointer"
                  >
                    <Eye className="mr-1.5 h-3.5 w-3.5" /> Xem bài làm
                  </Button>
                )}
              </div>
            )}

            {/* Top 3: Đồng */}
            {top3 && (
              <div className="order-3 rounded-xl border-3 border-foreground bg-amber-50 dark:bg-amber-950/30 p-5 shadow-[4px_4px_0px_hsl(var(--shadow-color))] text-center space-y-2">
                <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border-2 border-foreground bg-amber-600/30 font-black text-foreground text-sm">
                  #3
                </span>
                <h3 className="font-black text-base truncate">
                  {top3.participantName}
                </h3>
                <div className="text-2xl font-black text-foreground">
                  {top3.score}{" "}
                  <span className="text-xs font-semibold text-muted-foreground">
                    điểm
                  </span>
                </div>
                <p className="text-[11px] font-semibold text-muted-foreground">
                  Đúng {top3.correctCount}/{top3.totalQuestions} •{" "}
                  {formatDuration(top3.durationSeconds)}
                </p>
                {(isCreator ||
                  (currentUserId && currentUserId === top3.userId)) && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      handleOpenAttemptModal(
                        top3.attemptId,
                        top3.participantName,
                      )
                    }
                    className="w-full mt-2 border-2 border-foreground font-black text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))] bg-card hover:bg-accent/40 cursor-pointer"
                  >
                    <Eye className="mr-1.5 h-3.5 w-3.5" /> Xem bài làm
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* FULL LEADERBOARD TABLE */}
      <div className="rounded-xl border-3 border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))] overflow-hidden">
        <div className="border-b-2 border-foreground p-4 bg-muted/40 flex items-center justify-between">
          <h3 className="font-black uppercase text-sm sm:text-base text-foreground flex items-center gap-2">
            <Trophy className="h-4 w-4 text-primary" />
            Danh sách xếp hạng đầy đủ ({rankings.length})
          </h3>
        </div>

        {rankings.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground font-semibold text-sm">
            Chưa có thí sinh nào làm bài kiểm tra này. Hãy là người đầu tiên!
          </div>
        ) : (
          <div className="divide-y-2 divide-foreground/15 overflow-x-auto">
            {rankings.map((entry) => {
              const completedDate = entry.completedAt
                ? new Date(entry.completedAt).toLocaleDateString("vi-VN", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "—";

              const isTop1 = entry.rank === 1;
              const isTop2 = entry.rank === 2;
              const isTop3 = entry.rank === 3;
              const canViewAttempt =
                isCreator ||
                (!!currentUserId && currentUserId === entry.userId);

              return (
                <div
                  key={entry.attemptId}
                  className={`flex items-center justify-between p-3.5 sm:p-4 gap-3 transition ${
                    isTop1
                      ? "bg-primary/10"
                      : isTop2
                        ? "bg-slate-100/50 dark:bg-slate-900/50"
                        : isTop3
                          ? "bg-amber-50/50 dark:bg-amber-950/20"
                          : "hover:bg-muted/30"
                  }`}
                >
                  {/* Rank badge & Name */}
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border-2 border-foreground font-black text-xs sm:text-sm shrink-0 ${
                        isTop1
                          ? "bg-primary text-black shadow-[2px_2px_0px_#000]"
                          : isTop2
                            ? "bg-slate-300 text-black shadow-[2px_2px_0px_#000]"
                            : isTop3
                              ? "bg-amber-500/30 text-foreground shadow-[2px_2px_0px_#000]"
                              : "bg-muted text-foreground"
                      }`}
                    >
                      #{entry.rank}
                    </span>

                    <div className="min-w-0">
                      <div className="font-black text-sm sm:text-base text-foreground truncate flex items-center gap-2">
                        <span>{entry.participantName}</span>
                        {currentUserId && currentUserId === entry.userId && (
                          <span className="rounded bg-primary px-1.5 py-0.2 text-[10px] font-black uppercase text-black border border-foreground">
                            Bạn
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] font-semibold text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDuration(entry.durationSeconds)}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {completedDate}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Score, Correct Count & Action Button */}
                  <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    <div className="text-right">
                      <div className="text-base sm:text-xl font-black text-foreground">
                        {entry.score}{" "}
                        <span className="text-xs font-semibold text-muted-foreground">
                          đ
                        </span>
                      </div>
                      <div className="text-[11px] font-bold text-muted-foreground">
                        {entry.correctCount}/{entry.totalQuestions} đúng
                      </div>
                    </div>

                    {canViewAttempt && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          handleOpenAttemptModal(
                            entry.attemptId,
                            entry.participantName,
                          )
                        }
                        className="border-2 border-foreground font-black text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))] bg-card hover:bg-accent/40 h-8 px-2 sm:px-3 cursor-pointer shrink-0"
                      >
                        <Eye className="h-3.5 w-3.5 sm:mr-1.5" />
                        <span className="hidden sm:inline">Xem bài làm</span>
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAL XEM CHI TIẾT BÀI LÀM CỦA HỌC SINH */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="w-[calc(100%-1.5rem)] sm:max-w-2xl max-h-[90vh] flex flex-col p-4 sm:p-6 border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] overflow-hidden">
          <DialogHeader className="border-b-2 border-foreground/20 pb-3 text-left shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
              <div>
                <DialogTitle className="text-base sm:text-xl font-black uppercase tracking-tight flex items-center gap-2">
                  <span>📝</span> Bài làm của: {selectedStudentName}
                </DialogTitle>
                <DialogDescription className="text-xs font-semibold text-muted-foreground mt-0.5">
                  Chi tiết từng câu hỏi, lựa chọn của học sinh và kết quả chấm
                </DialogDescription>
              </div>

              {selectedAttemptId && (
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="border-2 border-foreground font-black text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))] h-8"
                >
                  <Link
                    href={`/quiz/results/${selectedAttemptId}`}
                    target="_blank"
                  >
                    Toàn màn hình <ExternalLink className="ml-1 h-3 w-3" />
                  </Link>
                </Button>
              )}
            </div>
          </DialogHeader>

          {isLoadingAttempt ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-3">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-xs font-bold text-muted-foreground">
                Đang tải chi tiết bài làm...
              </p>
            </div>
          ) : attemptError ? (
            <div className="rounded-lg border-2 border-destructive bg-destructive/10 p-4 text-xs font-bold text-destructive">
              {attemptError}
            </div>
          ) : attemptData ? (
            <div className="flex-1 overflow-y-auto space-y-4 pr-1 pt-1">
              {/* Score & summary mini-bar */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border-2 border-foreground bg-primary/20 p-2.5">
                  <span className="block text-[10px] font-black uppercase text-foreground/80">
                    Điểm số
                  </span>
                  <span className="text-lg sm:text-xl font-black text-foreground">
                    {attemptData.score}/10
                  </span>
                </div>
                <div className="rounded-lg border-2 border-foreground bg-success/20 p-2.5">
                  <span className="block text-[10px] font-black uppercase text-success">
                    Câu đúng
                  </span>
                  <span className="text-lg sm:text-xl font-black text-success">
                    {attemptData.correctCount}/{attemptData.totalQuestions}
                  </span>
                </div>
                <div className="rounded-lg border-2 border-foreground bg-destructive/20 p-2.5">
                  <span className="block text-[10px] font-black uppercase text-destructive">
                    Câu sai
                  </span>
                  <span className="text-lg sm:text-xl font-black text-destructive">
                    {attemptData.incorrectCount}/{attemptData.totalQuestions}
                  </span>
                </div>
              </div>

              {/* Filter controls */}
              <div className="flex items-center justify-between border-b border-foreground/20 pb-2">
                <span className="text-xs font-black uppercase text-foreground">
                  Danh sách câu hỏi ({attemptData.answers.length})
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setModalFilter("all")}
                    className={`px-2 py-0.5 rounded border text-[11px] font-bold cursor-pointer transition ${
                      modalFilter === "all"
                        ? "bg-foreground text-background font-black border-foreground"
                        : "bg-muted text-foreground border-foreground/30 hover:bg-muted/80"
                    }`}
                  >
                    Tất cả
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalFilter("wrong")}
                    className={`px-2 py-0.5 rounded border text-[11px] font-bold cursor-pointer transition ${
                      modalFilter === "wrong"
                        ? "bg-destructive text-white font-black border-destructive"
                        : "bg-muted text-foreground border-foreground/30 hover:bg-muted/80"
                    }`}
                  >
                    Sai ({attemptData.incorrectCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalFilter("correct")}
                    className={`px-2 py-0.5 rounded border text-[11px] font-bold cursor-pointer transition ${
                      modalFilter === "correct"
                        ? "bg-success text-black font-black border-success"
                        : "bg-muted text-foreground border-foreground/30 hover:bg-muted/80"
                    }`}
                  >
                    Đúng ({attemptData.correctCount})
                  </button>
                </div>
              </div>

              {/* Question list */}
              <div className="space-y-3">
                {attemptData.answers
                  .filter((a) => {
                    if (modalFilter === "wrong") return !a.isCorrect;
                    if (modalFilter === "correct") return a.isCorrect;
                    return true;
                  })
                  .map((ans, idx) => (
                    <div
                      key={ans.questionId}
                      className={`rounded-lg border-2 border-foreground p-3 space-y-2 text-left ${
                        ans.isCorrect ? "bg-card" : "bg-destructive/5"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-xs text-foreground">
                          Câu {idx + 1}: <MathText content={ans.questionText} />
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded border shrink-0 ${
                            ans.isCorrect
                              ? "bg-success/20 text-success border-success"
                              : "bg-destructive/20 text-destructive border-destructive"
                          }`}
                        >
                          {ans.isCorrect ? "✓ Đúng" : "✗ Sai"}
                        </span>
                      </div>

                      {ans.questionImageUrl && (
                        <div className="my-1.5">
                          <ImageLightbox
                            src={ans.questionImageUrl}
                            alt={ans.questionText}
                            thumbnailClassName="max-h-40 w-auto object-contain"
                          />
                        </div>
                      )}

                      {/* Options list */}
                      <div className="space-y-1.5 pt-1">
                        {ans.options.map((opt) => {
                          const isSelected = ans.selectedAnswer === opt.id;
                          const isCorrectAnswer = ans.correctAnswer === opt.id;

                          let optStyle =
                            "border-foreground/20 bg-muted/30 text-foreground";
                          if (isSelected && ans.isCorrect) {
                            optStyle =
                              "border-success bg-success/20 text-success font-black border-2";
                          } else if (isSelected && !ans.isCorrect) {
                            optStyle =
                              "border-destructive bg-destructive/20 text-destructive font-black border-2";
                          } else if (isCorrectAnswer && !ans.isCorrect) {
                            optStyle =
                              "border-success bg-success/15 text-success font-bold border-2";
                          }

                          return (
                            <div
                              key={opt.id}
                              className={`flex items-center justify-between rounded p-2 text-xs border ${optStyle}`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold">
                                  {opt.id}.
                                </span>
                                <span>
                                  <MathText content={opt.text} />
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 text-[10px] font-bold shrink-0">
                                {isSelected && (
                                  <span className="rounded px-1.5 py-0.5 bg-foreground/10 text-foreground">
                                    Học sinh chọn
                                  </span>
                                )}
                                {isCorrectAnswer && (
                                  <span className="rounded px-1.5 py-0.5 bg-success text-black font-black">
                                    Đáp án đúng
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Explanation */}
                      {ans.explanation && (
                        <div className="rounded border border-primary/40 bg-primary/10 p-2 text-[11px] text-foreground space-y-0.5">
                          <strong className="block font-black text-primary uppercase text-[10px]">
                            💡 Giải thích:
                          </strong>
                          <div className="font-medium text-muted-foreground">
                            <MathText content={ans.explanation} />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
