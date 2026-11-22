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
  ShieldAlert,
  AlertTriangle,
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
  const [rankingData, setRankingData] =
    React.useState<ExamRankingResult>(initialData);
  const { exam, stats, rankings, unrankedAttempts = [] } = rankingData;
  const suspiciousCount = stats.suspiciousCount ?? 0;
  const invalidCount = stats.invalidCount ?? unrankedAttempts.length;
  const [isCopied, setIsCopied] = React.useState<boolean>(false);
  const [rankingTab, setRankingTab] = React.useState<
    "all" | "suspicious" | "invalid"
  >("all");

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

  // Teacher Review Decision Suite state
  const [reviewStatusInput, setReviewStatusInput] = React.useState<
    "VALID" | "PENALIZED" | "INVALID"
  >("VALID");
  const [penaltyPointsInput, setPenaltyPointsInput] =
    React.useState<string>("0");
  const [reviewNoteInput, setReviewNoteInput] = React.useState<string>("");
  const [isSubmittingReview, setIsSubmittingReview] =
    React.useState<boolean>(false);

  const refreshRankingData = async () => {
    try {
      const res = await fetch(`/api/exams/share/${exam.shareCode}/ranking`);
      if (res.ok) {
        const data: ExamRankingResult = await res.json();
        setRankingData(data);
      }
    } catch (err) {
      console.error("Failed to refresh ranking:", err);
    }
  };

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
      setReviewStatusInput(
        (data.reviewStatus as "VALID" | "PENALIZED" | "INVALID") || "VALID",
      );
      setPenaltyPointsInput(
        data.penaltyPoints !== undefined && data.penaltyPoints !== null
          ? String(data.penaltyPoints)
          : "0",
      );
      setReviewNoteInput(data.reviewNote || "");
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

  const handleSubmitReview = async () => {
    if (!selectedAttemptId || !isCreator) return;
    setIsSubmittingReview(true);
    try {
      const penaltyNum = parseFloat(penaltyPointsInput) || 0;
      const res = await fetch(`/api/attempts/${selectedAttemptId}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reviewStatus: reviewStatusInput,
          penaltyPoints: reviewStatusInput === "PENALIZED" ? penaltyNum : 0,
          reviewNote: reviewNoteInput.trim() || undefined,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Không thể lưu quyết định xét duyệt.");
      }

      const updated = await res.json();
      toast.success("Đã cập nhật xét duyệt bài thi thành công!");

      if (attemptData) {
        setAttemptData({
          ...attemptData,
          reviewStatus: updated.reviewStatus,
          penaltyPoints: updated.penaltyPoints,
          reviewNote: updated.reviewNote,
          score: updated.score,
        });
      }

      await refreshRankingData();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Lỗi khi lưu xét duyệt.",
      );
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const displayedRankings = React.useMemo(() => {
    if (rankingTab === "suspicious") {
      const list = [
        ...rankings.filter(
          (r) =>
            r.reviewStatus === "SUSPICIOUS" ||
            (r.tabSwitchCount && r.tabSwitchCount > 0),
        ),
        ...unrankedAttempts.filter(
          (r) =>
            r.reviewStatus === "SUSPICIOUS" ||
            (r.tabSwitchCount && r.tabSwitchCount > 0),
        ),
      ];
      return list;
    }
    if (rankingTab === "invalid") {
      return unrankedAttempts;
    }
    return rankings;
  }, [rankingTab, rankings, unrankedAttempts]);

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
        <div className="border-b-2 border-foreground p-4 bg-muted/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-black uppercase text-sm sm:text-base text-foreground flex items-center gap-2">
            <Trophy className="h-4 w-4 text-primary" />
            {rankingTab === "all"
              ? `Bảng xếp hạng chính thức (${rankings.length})`
              : rankingTab === "suspicious"
                ? `Danh sách nghi vấn rời tab (${displayedRankings.length})`
                : `Danh sách bài thi bị hủy (${unrankedAttempts.length})`}
          </h3>

          {/* Filter tabs (accessible to teacher, or if suspicious / invalid attempts exist) */}
          {(isCreator || suspiciousCount > 0 || invalidCount > 0) && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setRankingTab("all")}
                className={`px-2.5 py-1 rounded-lg border-2 text-xs font-black transition cursor-pointer ${
                  rankingTab === "all"
                    ? "bg-primary text-black border-foreground shadow-[2px_2px_0px_#000]"
                    : "bg-muted text-foreground border-foreground/30 hover:bg-muted/80"
                }`}
              >
                Xếp hạng ({rankings.length})
              </button>

              <button
                type="button"
                onClick={() => setRankingTab("suspicious")}
                className={`px-2.5 py-1 rounded-lg border-2 text-xs font-black transition cursor-pointer flex items-center gap-1 ${
                  rankingTab === "suspicious"
                    ? "bg-amber-400 text-black border-foreground shadow-[2px_2px_0px_#000]"
                    : "bg-muted text-amber-700 dark:text-amber-400 border-foreground/30 hover:bg-muted/80"
                }`}
              >
                <AlertTriangle className="h-3 w-3" /> Nghi vấn (
                {suspiciousCount})
              </button>

              {isCreator && (
                <button
                  type="button"
                  onClick={() => setRankingTab("invalid")}
                  className={`px-2.5 py-1 rounded-lg border-2 text-xs font-black transition cursor-pointer flex items-center gap-1 ${
                    rankingTab === "invalid"
                      ? "bg-destructive text-white border-foreground shadow-[2px_2px_0px_#000]"
                      : "bg-muted text-destructive border-foreground/30 hover:bg-muted/80"
                  }`}
                >
                  ⛔ Bị hủy ({invalidCount})
                </button>
              )}
            </div>
          )}
        </div>

        {displayedRankings.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground font-semibold text-sm">
            {rankingTab === "all"
              ? "Chưa có thí sinh nào làm bài kiểm tra này. Hãy là người đầu tiên!"
              : rankingTab === "suspicious"
                ? "Không có bài thi nào có dấu hiệu nghi vấn chuyển tab."
                : "Không có bài thi nào bị đánh dấu không hợp lệ."}
          </div>
        ) : (
          <div className="divide-y-2 divide-foreground/15 overflow-x-auto">
            {displayedRankings.map((entry) => {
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
              const isDisqualified = entry.reviewStatus === "INVALID";
              const canViewAttempt =
                isCreator ||
                (!!currentUserId && currentUserId === entry.userId);

              return (
                <div
                  key={entry.attemptId}
                  className={`flex items-center justify-between p-3.5 sm:p-4 gap-3 transition ${
                    isDisqualified
                      ? "bg-destructive/5 hover:bg-destructive/10"
                      : isTop1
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
                        isDisqualified
                          ? "bg-destructive/20 text-destructive border-destructive"
                          : isTop1
                            ? "bg-primary text-black shadow-[2px_2px_0px_#000]"
                            : isTop2
                              ? "bg-slate-300 text-black shadow-[2px_2px_0px_#000]"
                              : isTop3
                                ? "bg-amber-500/30 text-foreground shadow-[2px_2px_0px_#000]"
                                : "bg-muted text-foreground"
                      }`}
                    >
                      {isDisqualified ? "⛔" : `#${entry.rank}`}
                    </span>

                    <div className="min-w-0 space-y-0.5">
                      <div className="font-black text-sm sm:text-base text-foreground truncate flex items-center gap-2 flex-wrap">
                        <span>{entry.participantName}</span>
                        {currentUserId && currentUserId === entry.userId && (
                          <span className="rounded bg-primary px-1.5 py-0.2 text-[10px] font-black uppercase text-black border border-foreground">
                            Bạn
                          </span>
                        )}

                        {/* Proctoring Badges */}
                        {entry.tabSwitchCount !== undefined &&
                          entry.tabSwitchCount > 0 && (
                            <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-black text-amber-700 dark:text-amber-300 border border-amber-500/40">
                              <AlertTriangle className="h-2.5 w-2.5" />
                              {entry.tabSwitchCount} lần đổi tab
                            </span>
                          )}

                        {entry.reviewStatus === "INVALID" && (
                          <span className="inline-flex items-center gap-1 rounded bg-destructive/15 px-1.5 py-0.5 text-[10px] font-black text-destructive border border-destructive/40">
                            ⛔ Bị loại
                          </span>
                        )}

                        {entry.reviewStatus === "PENALIZED" && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-black text-amber-700 dark:text-amber-400 border border-amber-500/40">
                            ⚠️ Trừ {entry.penaltyPoints}đ
                          </span>
                        )}

                        {entry.reviewStatus === "SUSPICIOUS" && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-400/25 px-1.5 py-0.5 text-[10px] font-black text-amber-800 dark:text-amber-300 border border-amber-400/50">
                            ⚠️ Nghi vấn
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
                    {entry.reviewStatus === "INVALID" ? (
                      <div className="text-right">
                        <div className="text-sm sm:text-base font-black text-destructive line-through">
                          {entry.originalScore ?? entry.score} đ
                        </div>
                        <div className="text-[10px] font-black uppercase text-destructive">
                          Bị loại khỏi BXH
                        </div>
                      </div>
                    ) : entry.reviewStatus === "PENALIZED" ? (
                      <div className="text-right">
                        <div className="text-base sm:text-xl font-black text-foreground">
                          {entry.score}{" "}
                          <span className="text-xs font-semibold text-muted-foreground">
                            đ
                          </span>
                        </div>
                        {entry.originalScore !== undefined &&
                          entry.originalScore !== null && (
                            <div className="text-[10px] font-bold text-muted-foreground line-through">
                              Gốc: {entry.originalScore}đ (-
                              {entry.penaltyPoints}
                              đ)
                            </div>
                          )}
                      </div>
                    ) : (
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
                    )}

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

              {/* Proctoring & Tab Switch Telemetry */}
              {(exam.enableTabMonitoring ||
                (attemptData.tabSwitchCount !== undefined &&
                  attemptData.tabSwitchCount > 0) ||
                attemptData.reviewStatus !== "VALID") && (
                <div className="rounded-xl border-2 border-foreground bg-amber-500/10 p-4 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-5 w-5 text-amber-600" />
                      <span className="font-black uppercase text-xs sm:text-sm text-foreground">
                        Giám sát chuyển tab & Vi phạm phòng thi
                      </span>
                    </div>
                    <div>
                      {attemptData.reviewStatus === "INVALID" ? (
                        <Badge
                          variant="destructive"
                          className="font-black text-xs uppercase"
                        >
                          ⛔ Đã hủy bài
                        </Badge>
                      ) : attemptData.reviewStatus === "PENALIZED" ? (
                        <Badge className="bg-amber-500 text-black font-black text-xs uppercase">
                          ⚠️ Đã trừ {attemptData.penaltyPoints} điểm
                        </Badge>
                      ) : attemptData.reviewStatus === "SUSPICIOUS" ? (
                        <Badge className="bg-amber-400 text-black font-black text-xs uppercase">
                          ⚠️ Nghi vấn chuyển tab
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-success text-success font-black text-xs uppercase"
                        >
                          ✓ Hợp lệ
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="bg-card border border-foreground/20 rounded p-2">
                      <span className="text-muted-foreground block text-[11px]">
                        Số lần rời tab
                      </span>
                      <strong className="text-sm sm:text-base font-black text-foreground">
                        {attemptData.tabSwitchCount ?? 0} lần
                      </strong>
                    </div>
                    <div className="bg-card border border-foreground/20 rounded p-2">
                      <span className="text-muted-foreground block text-[11px]">
                        Điểm gốc
                      </span>
                      <strong className="text-sm sm:text-base font-black text-foreground">
                        {attemptData.originalScore ?? attemptData.score} đ
                      </strong>
                    </div>
                    <div className="bg-card border border-foreground/20 rounded p-2">
                      <span className="text-muted-foreground block text-[11px]">
                        Điểm bị trừ
                      </span>
                      <strong className="text-sm sm:text-base font-black text-destructive">
                        -{attemptData.penaltyPoints ?? 0} đ
                      </strong>
                    </div>
                  </div>

                  {/* Switch Logs Timeline */}
                  {Array.isArray(attemptData.tabSwitchLogs) &&
                    attemptData.tabSwitchLogs.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-foreground/15">
                        <span className="text-[11px] font-black uppercase text-foreground/80 block">
                          Nhật ký các lần rời khỏi tab thi:
                        </span>
                        <div className="max-h-32 overflow-y-auto space-y-1 pr-1">
                          {attemptData.tabSwitchLogs.map((log, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between text-xs bg-card/90 border border-foreground/15 rounded px-2.5 py-1.5"
                            >
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-muted-foreground">
                                  #{idx + 1}
                                </span>
                                <span className="font-semibold text-foreground">
                                  Rời tab:{" "}
                                  {new Date(log.at).toLocaleTimeString("vi-VN")}
                                </span>
                              </div>
                              <div className="font-black text-amber-600">
                                Ra ngoài: {log.durationSeconds}s
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  {attemptData.reviewNote && (
                    <div className="rounded bg-card border border-foreground/20 p-2.5 text-xs">
                      <strong className="font-bold text-foreground">
                        Ghi chú của giáo viên:{" "}
                      </strong>
                      <span className="text-muted-foreground">
                        {attemptData.reviewNote}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Teacher Decision Form */}
              {isCreator && (
                <div className="rounded-xl border-2 border-foreground bg-card p-4 space-y-3">
                  <div className="flex items-center gap-2 border-b border-foreground/20 pb-2">
                    <span className="text-lg">⚖️</span>
                    <h4 className="font-black uppercase text-xs sm:text-sm text-foreground">
                      Quyết định xử lý bài thi (Dành cho Giáo viên)
                    </h4>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1.5">
                        Chọn kết luận xét duyệt:
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => setReviewStatusInput("VALID")}
                          className={`p-2.5 rounded-lg border-2 text-xs font-bold text-left transition cursor-pointer flex flex-col gap-0.5 ${
                            reviewStatusInput === "VALID"
                              ? "border-success bg-success/15 text-foreground ring-2 ring-success"
                              : "border-foreground/20 bg-muted/30 text-muted-foreground hover:bg-muted/50"
                          }`}
                        >
                          <span className="font-black text-success flex items-center gap-1">
                            ✓ Hợp lệ
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            Công nhận kết quả bài thi
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setReviewStatusInput("PENALIZED")}
                          className={`p-2.5 rounded-lg border-2 text-xs font-bold text-left transition cursor-pointer flex flex-col gap-0.5 ${
                            reviewStatusInput === "PENALIZED"
                              ? "border-amber-500 bg-amber-500/15 text-foreground ring-2 ring-amber-500"
                              : "border-foreground/20 bg-muted/30 text-muted-foreground hover:bg-muted/50"
                          }`}
                        >
                          <span className="font-black text-amber-600 flex items-center gap-1">
                            ⚠️ Trừ điểm
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            Trừ điểm vi phạm, vẫn xếp hạng
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setReviewStatusInput("INVALID")}
                          className={`p-2.5 rounded-lg border-2 text-xs font-bold text-left transition cursor-pointer flex flex-col gap-0.5 ${
                            reviewStatusInput === "INVALID"
                              ? "border-destructive bg-destructive/15 text-foreground ring-2 ring-destructive"
                              : "border-foreground/20 bg-muted/30 text-muted-foreground hover:bg-muted/50"
                          }`}
                        >
                          <span className="font-black text-destructive flex items-center gap-1">
                            ⛔ Hủy bài thi
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            0 điểm & loại khỏi BXH
                          </span>
                        </button>
                      </div>
                    </div>

                    {reviewStatusInput === "PENALIZED" && (
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-foreground block">
                          Số điểm muốn trừ (tối đa{" "}
                          {attemptData.originalScore ?? attemptData.score}đ):
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max={attemptData.originalScore ?? attemptData.score}
                          value={penaltyPointsInput}
                          onChange={(e) =>
                            setPenaltyPointsInput(e.target.value)
                          }
                          className="w-full sm:w-48 rounded-lg border-2 border-foreground bg-background px-3 py-1.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary"
                          placeholder="Ví dụ: 1.0"
                        />
                      </div>
                    )}

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-foreground block">
                        Lý do / Lời nhắn cho học sinh:
                      </label>
                      <textarea
                        rows={2}
                        value={reviewNoteInput}
                        onChange={(e) => setReviewNoteInput(e.target.value)}
                        placeholder="Nhập lý do trừ điểm hoặc hủy bài để thí sinh được biết..."
                        className="w-full rounded-lg border-2 border-foreground bg-background p-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>

                    <div className="pt-1 flex justify-end">
                      <Button
                        type="button"
                        onClick={handleSubmitReview}
                        disabled={isSubmittingReview}
                        className="border-2 border-foreground bg-primary text-black font-black uppercase text-xs shadow-[2px_2px_0px_#000] hover:bg-primary/90"
                      >
                        {isSubmittingReview ? (
                          <>
                            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />{" "}
                            Đang lưu...
                          </>
                        ) : (
                          "Lưu quyết định xét duyệt"
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              )}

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
