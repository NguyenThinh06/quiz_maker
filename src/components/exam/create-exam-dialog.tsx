"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  FileCheck,
  Clock,
  Shuffle,
  Copy,
  Check,
  Play,
  Share2,
  Sparkles,
  Lock,
  Eye,
  Trophy,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";

interface CreateExamDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  libraryId: string;
  libraryName: string;
  totalQuestions: number;
  onExamCreated?: () => void;
}

export function CreateExamDialog({
  open,
  onOpenChange,
  libraryId,
  libraryName,
  totalQuestions,
  onExamCreated,
}: CreateExamDialogProps) {
  const router = useRouter();

  const [title, setTitle] = React.useState(`Bài kiểm tra: ${libraryName}`);
  const [questionCount, setQuestionCount] = React.useState<number>(
    Math.min(10, Math.max(1, totalQuestions)),
  );
  const [questionCountInput, setQuestionCountInput] = React.useState<string>(
    String(Math.min(10, Math.max(1, totalQuestions))),
  );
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
  const [enableTabMonitoring, setEnableTabMonitoring] =
    React.useState<boolean>(false);
  const [maxTabSwitchesInput, setMaxTabSwitchesInput] =
    React.useState<string>("0");

  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);
  const [errorMsg, setErrorMsg] = React.useState<string>("");

  // Result state after creation
  const [createdExam, setCreatedExam] = React.useState<{
    id: string;
    shareCode: string;
    title: string;
  } | null>(null);
  const [isCopied, setIsCopied] = React.useState<boolean>(false);

  // Handle dialog open/close with reset
  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) {
      const defaultCount = Math.min(10, Math.max(1, totalQuestions));
      setTitle(`Bài kiểm tra: ${libraryName}`);
      setQuestionCount(defaultCount);
      setQuestionCountInput(String(defaultCount));
      setTimeLimitMinutes(15);
      setIsCustomTime(false);
      setCustomMinutesInput("15");
      setShuffleQuestions(true);
      setShuffleOptions(false);
      setShowResultsMode("FULL");
      setMaxAttemptsPreset(0);
      setCustomMaxAttempts("2");
      setAccessCode("");
      setShowRanking(true);
      setAllowRetake(true);
      setEnableTabMonitoring(false);
      setMaxTabSwitchesInput("0");
      setCreatedExam(null);
      setErrorMsg("");
      setIsCopied(false);
    }
    onOpenChange(isOpen);
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg("Vui lòng nhập tiêu đề bài kiểm tra.");
      return;
    }

    const finalTime = isCustomTime
      ? parseInt(customMinutesInput, 10) || 15
      : timeLimitMinutes;

    const finalMaxAttempts =
      maxAttemptsPreset === -1
        ? parseInt(customMaxAttempts, 10) || 0
        : maxAttemptsPreset;

    const parsedQuestionCount = parseInt(questionCountInput, 10);
    const finalQuestionCount =
      isNaN(parsedQuestionCount) || parsedQuestionCount < 1
        ? 1
        : Math.min(totalQuestions, parsedQuestionCount);

    const parsedMaxTabSwitches = parseInt(maxTabSwitchesInput, 10);
    const finalMaxTabSwitches =
      isNaN(parsedMaxTabSwitches) || parsedMaxTabSwitches < 0
        ? 0
        : parsedMaxTabSwitches;

    setIsSubmitting(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          libraryId,
          title: title.trim(),
          questionCount: finalQuestionCount,
          timeLimitMinutes: finalTime,
          shuffleQuestions,
          shuffleOptions,
          showResultsMode,
          maxAttempts: finalMaxAttempts,
          accessCode: accessCode.trim() || undefined,
          showRanking,
          allowRetake,
          enableTabMonitoring,
          maxTabSwitches: finalMaxTabSwitches,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể tạo bài kiểm tra.");
      }

      setCreatedExam(data.exam);
      toast.success("Tạo bài kiểm tra thành công!");
      if (onExamCreated) {
        onExamCreated();
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Đã có lỗi xảy ra khi tạo.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const getShareUrl = () => {
    if (!createdExam) return "";
    return `${window.location.origin}/exam/${createdExam.shareCode}`;
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(getShareUrl());
      setIsCopied(true);
      toast.success("Đã sao chép liên kết vào bộ nhớ tạm!");
      setTimeout(() => setIsCopied(false), 2500);
    } catch {
      toast.error("Không thể sao chép liên kết.");
    }
  };

  const handleStartExamNow = () => {
    if (createdExam) {
      onOpenChange(false);
      router.push(`/exam/${createdExam.shareCode}`);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] sm:max-w-2xl max-h-[90vh] overflow-y-auto border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] p-5 sm:p-7">
        {!createdExam ? (
          <>
            <DialogHeader className="border-b-2 border-foreground/20 pb-4 text-left">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-foreground bg-primary shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                  <FileCheck className="h-5 w-5 text-black" />
                </span>
                <div>
                  <DialogTitle className="text-xl font-black uppercase tracking-tight">
                    Tạo bài kiểm tra mới
                  </DialogTitle>
                  <DialogDescription className="text-xs font-semibold text-muted-foreground mt-0.5">
                    Tùy chỉnh số câu, thời gian và tạo link chia sẻ cho học sinh
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            {errorMsg && (
              <div className="rounded border-2 border-destructive bg-destructive/10 p-3 text-xs font-bold text-destructive">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleCreateExam} className="space-y-4 pt-1">
              {/* Tiêu đề bài kiểm tra */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="examTitle"
                  className="text-xs font-black uppercase"
                >
                  Tên bài kiểm tra
                </Label>
                <Input
                  id="examTitle"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Kiểm tra 15 phút - Chương 1"
                  required
                  className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                />
              </div>

              {/* Chọn số lượng câu hỏi */}
              <div className="space-y-2 rounded-lg border-2 border-foreground bg-muted/40 p-3.5">
                <div className="flex items-center justify-between">
                  <Label
                    htmlFor="questionCount"
                    className="text-xs font-black uppercase flex items-center gap-1.5"
                  >
                    <Sparkles className="h-4 w-4 text-primary" />
                    Số lượng câu hỏi lấy từ thư viện
                  </Label>
                  <span className="rounded border border-foreground bg-primary px-2 py-0.5 text-xs font-black text-black">
                    {questionCount} / {totalQuestions} câu
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={1}
                    max={totalQuestions}
                    value={questionCount}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setQuestionCount(val);
                      setQuestionCountInput(String(val));
                    }}
                    className="flex-1 accent-primary cursor-pointer"
                  />
                  <Input
                    type="number"
                    min={1}
                    max={totalQuestions}
                    value={questionCountInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      setQuestionCountInput(val);
                      const parsed = parseInt(val, 10);
                      if (
                        !isNaN(parsed) &&
                        parsed >= 1 &&
                        parsed <= totalQuestions
                      ) {
                        setQuestionCount(parsed);
                      }
                    }}
                    onBlur={() => {
                      const parsed = parseInt(questionCountInput, 10);
                      if (isNaN(parsed) || parsed < 1) {
                        setQuestionCount(1);
                        setQuestionCountInput("1");
                      } else if (parsed > totalQuestions) {
                        setQuestionCount(totalQuestions);
                        setQuestionCountInput(String(totalQuestions));
                      } else {
                        setQuestionCount(parsed);
                        setQuestionCountInput(String(parsed));
                      }
                    }}
                    className="w-16 h-8 text-center font-black border-2 border-foreground text-xs"
                  />
                </div>
                <p className="text-[11px] font-medium text-muted-foreground">
                  Hệ thống sẽ lấy ngẫu nhiên {questionCount} câu từ tổng số{" "}
                  {totalQuestions} câu trong thư viện này.
                </p>
              </div>

              {/* Thời gian làm bài */}
              <div className="space-y-2">
                <Label className="text-xs font-black uppercase flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-primary" />
                  Thời gian làm bài thi
                </Label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: "15 phút", val: 15 },
                    { label: "30 phút", val: 30 },
                    { label: "45 phút", val: 45 },
                    { label: "60 phút", val: 60 },
                    { label: "Không giới hạn", val: 0 },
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
                      onChange={(e) => setCustomMinutesInput(e.target.value)}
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
                          onChange={(e) => setCustomMaxAttempts(e.target.value)}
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
                      htmlFor="accessCode"
                      className="text-xs font-black uppercase flex items-center gap-1.5"
                    >
                      <Lock className="h-4 w-4 text-primary" />
                      Mật mã bài thi (Tùy chọn)
                    </Label>
                    <Input
                      id="accessCode"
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
                      onChange={(e) => setShuffleQuestions(e.target.checked)}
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

              {/* Giám sát chuyển tab & Chống gian lận (Anti-Cheat Proctoring) */}
              <div className="space-y-2.5 border-t border-foreground/15 pt-3">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-black uppercase flex items-center gap-1.5">
                    <ShieldAlert className="h-4 w-4 text-destructive" />
                    Giám sát chuyển tab &amp; Chống gian lận
                  </Label>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-primary/20 text-foreground border border-foreground/30">
                    Proctoring
                  </span>
                </div>

                <div className="space-y-2">
                  <label className="flex items-start gap-2.5 p-2.5 rounded border-2 border-foreground/40 bg-muted/20 cursor-pointer hover:bg-muted/40 transition">
                    <input
                      type="checkbox"
                      checked={enableTabMonitoring}
                      onChange={(e) => setEnableTabMonitoring(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-2 border-foreground accent-primary"
                    />
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold block text-foreground">
                        Bật giám sát chuyển tab / rời màn hình thi
                      </span>
                      <span className="text-[11px] text-muted-foreground block font-medium">
                        Hệ thống tự động ghi lại số lần và thời gian thí sinh
                        rời tab. Giáo viên có thể xem timeline vi phạm để quyết
                        định hợp lệ, trừ điểm hoặc hủy bài.
                      </span>
                    </div>
                  </label>

                  {enableTabMonitoring && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded border border-foreground/30 bg-primary/10 ml-6">
                      <div className="space-y-0.5">
                        <span className="text-xs font-bold text-foreground">
                          Cảnh báo giới hạn số lần chuyển tab
                        </span>
                        <p className="text-[11px] text-muted-foreground font-medium">
                          (Mặc định 0 = Không giới hạn, chỉ ghi nhận nhật ký vi
                          phạm cho giáo viên duyệt)
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Input
                          type="number"
                          min={0}
                          max={50}
                          value={maxTabSwitchesInput}
                          onChange={(e) =>
                            setMaxTabSwitchesInput(e.target.value)
                          }
                          onBlur={() => {
                            const parsed = parseInt(maxTabSwitchesInput, 10);
                            if (isNaN(parsed) || parsed < 0) {
                              setMaxTabSwitchesInput("0");
                            } else if (parsed > 50) {
                              setMaxTabSwitchesInput("50");
                            } else {
                              setMaxTabSwitchesInput(String(parsed));
                            }
                          }}
                          className="w-20 h-7 border-2 border-foreground font-black text-center text-xs bg-background"
                        />
                        <span className="text-[11px] font-bold text-muted-foreground">
                          lần
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <DialogFooter className="gap-2 sm:gap-0 pt-3 border-t border-foreground/15">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="border-2 border-foreground font-bold"
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting || totalQuestions === 0}
                  className="bg-primary text-black font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
                >
                  {isSubmitting ? "Đang tạo..." : "Xác nhận tạo bài kiểm tra"}
                </Button>
              </DialogFooter>
            </form>
          </>
        ) : (
          /* MÀN HÌNH SAU KHI TẠO XONG: HIỆN LINK & NÚT VÀO LÀM NGAY */
          <div className="space-y-5 text-center py-1">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-3 border-foreground bg-primary shadow-[3px_3px_0px_hsl(var(--shadow-color))]">
              <Check className="h-8 w-8 text-black stroke-[3]" />
            </div>

            <div className="space-y-1 px-4 sm:px-6">
              <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-foreground break-words leading-tight">
                Tạo bài kiểm tra thành công!
              </h3>
              <p className="text-xs font-semibold text-muted-foreground break-words mt-1">
                {createdExam.title} • Mã đề:{" "}
                <strong className="font-mono text-foreground uppercase tracking-wider">
                  {createdExam.shareCode}
                </strong>
              </p>
            </div>

            {/* Ô sao chép link */}
            <div className="space-y-2.5 rounded-xl border-2 border-foreground bg-muted/60 p-4 text-left shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
              <Label className="text-[11px] font-black uppercase tracking-wide text-foreground flex items-center gap-1.5">
                <Share2 className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>
                  Liên kết tham gia bài thi (Chia sẻ cho học sinh / thí sinh)
                </span>
              </Label>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <Input
                  readOnly
                  value={getShareUrl()}
                  className="min-w-0 flex-1 border-2 border-foreground bg-background font-mono text-xs font-bold selection:bg-primary h-10"
                />
                <Button
                  type="button"
                  onClick={handleCopyLink}
                  className="border-2 border-foreground bg-primary text-black font-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 shrink-0 h-10 px-4 cursor-pointer"
                >
                  {isCopied ? (
                    <>
                      <Check className="mr-1.5 h-4 w-4" /> Đã chép
                    </>
                  ) : (
                    <>
                      <Copy className="mr-1.5 h-4 w-4" /> Sao chép
                    </>
                  )}
                </Button>
              </div>
              <p className="text-[11px] font-medium text-muted-foreground leading-relaxed">
                🔒 Thư viện vẫn giữ riêng tư. Bất kỳ ai có liên kết này đều có
                thể nhập tên và tham gia làm bài mà không cần đăng nhập.
              </p>
            </div>

            {/* Hai lựa chọn hành động nổi bật theo đúng yêu cầu người dùng */}
            <div className="space-y-2.5 pt-1">
              <Button
                type="button"
                onClick={handleStartExamNow}
                className="w-full bg-primary text-black font-black uppercase text-sm py-5 border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 transition cursor-pointer"
              >
                <Play className="mr-2 h-4 w-4 fill-current" />
                Vào làm bài ngay (Dành cho người học)
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="w-full border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))] cursor-pointer hover:bg-accent/40"
              >
                Đóng & Xem danh sách bài kiểm tra
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
