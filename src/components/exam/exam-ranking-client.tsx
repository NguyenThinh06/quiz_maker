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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExamRankingResult } from "@/services/exam.service";
import { toast } from "sonner";

interface ExamRankingClientProps {
  initialData: ExamRankingResult;
}

export function ExamRankingClient({ initialData }: ExamRankingClientProps) {
  const { exam, stats, rankings } = initialData;
  const [isCopied, setIsCopied] = React.useState<boolean>(false);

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
          <Link href={`/exam/${exam.shareCode}`}>
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Làm bài thi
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
                      <div className="font-black text-sm sm:text-base text-foreground truncate">
                        {entry.participantName}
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

                  {/* Score & Correct Count */}
                  <div className="text-right shrink-0">
                    <div className="text-base sm:text-xl font-black text-foreground">
                      {entry.score}{" "}
                      <span className="text-xs font-semibold text-muted-foreground">
                        đ
                      </span>
                    </div>
                    <div className="text-[11px] font-bold text-muted-foreground">
                      {entry.correctCount}/{entry.totalQuestions} câu đúng
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
