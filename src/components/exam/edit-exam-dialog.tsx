"use client";

import * as React from "react";
import Link from "next/link";
import {
  Settings,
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
  ArrowRight,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";

interface ExamEditingData {
  id: string;
  shareCode: string;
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
  enableTabMonitoring?: boolean;
  maxTabSwitches?: number | null;
  isActive: boolean;
  questionIds: string[];
  questionCount: number;
  library: {
    id: string;
    name: string;
    topic: string | null;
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
  const [enableTabMonitoring, setEnableTabMonitoring] =
    React.useState<boolean>(false);
  const [maxTabSwitchesInput, setMaxTabSwitchesInput] =
    React.useState<string>("0");
  const [isActive, setIsActive] = React.useState<boolean>(true);
  const [questionIds, setQuestionIds] = React.useState<string[]>([]);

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
        setEnableTabMonitoring(exam.enableTabMonitoring ?? false);
        const mts = exam.maxTabSwitches ?? 0;
        setMaxTabSwitchesInput(String(mts));
        setIsActive(exam.isActive ?? true);

        const currentQIds = Array.isArray(exam.questionIds)
          ? (exam.questionIds as string[])
          : [];
        setQuestionIds(currentQIds);
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setErrorMsg(
            err instanceof Error ? err.message : "Đã có lỗi xảy ra khi tải.",
          );
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [open, examId]);

  // Submit all changes to Exam settings
  const handleSaveExam = async () => {
    if (!examId) return;

    if (!title.trim()) {
      setErrorMsg("Tiêu đề bài kiểm tra không được để trống.");
      return;
    }

    const finalTime = isCustomTime
      ? parseInt(customMinutesInput, 10) || 15
      : timeLimitMinutes;

    const finalMaxAttempts =
      maxAttemptsPreset === -1
        ? parseInt(customMaxAttempts, 10) || 0
        : maxAttemptsPreset;

    const parsedMaxTabSwitches = parseInt(maxTabSwitchesInput, 10);
    const finalMaxTabSwitches =
      isNaN(parsedMaxTabSwitches) || parsedMaxTabSwitches < 0
        ? 0
        : parsedMaxTabSwitches;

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
          enableTabMonitoring,
          maxTabSwitches: finalMaxTabSwitches,
          isActive,
          questionIds,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Không thể lưu bài kiểm tra.");
      }

      toast.success("Cập nhật cài đặt bài kiểm tra thành công!");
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] sm:max-w-2xl max-h-[90vh] overflow-y-auto border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] p-5 sm:p-7">
        <DialogHeader className="border-b-2 border-foreground/20 pb-4 text-left">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-foreground bg-primary shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
              <Settings className="h-5 w-5 text-black" />
            </span>
            <div>
              <DialogTitle className="text-xl font-black uppercase tracking-tight">
                Cài đặt bài kiểm tra
              </DialogTitle>
              <DialogDescription className="text-xs font-semibold text-muted-foreground mt-0.5">
                Chỉnh sửa cấu hình thi, thời gian, bảo mật và quyền truy cập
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
            {/* Quick banner to open full question editor page */}
            {examData && (
              <div className="flex items-center justify-between p-3 rounded-lg border-2 border-foreground bg-primary/15">
                <div>
                  <span className="text-xs font-black uppercase block text-foreground flex items-center gap-1.5">
                    <FileQuestion className="h-4 w-4 text-primary" />
                    Quản lý danh sách câu hỏi đề thi
                  </span>
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Đang có {examData.questionCount} câu hỏi được chọn cho đề
                    thi này.
                  </span>
                </div>
                <Button
                  asChild
                  size="sm"
                  onClick={() => onOpenChange(false)}
                  className="bg-primary text-black font-black uppercase text-xs border border-foreground shadow-[1px_1px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 shrink-0"
                >
                  <Link href={`/exam/${examData.shareCode}/edit`}>
                    Mở trang sửa câu hỏi{" "}
                    <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            )}

            {/* Trạng thái bài thi (Active / Closed) */}
            <div className="flex items-center justify-between p-3 rounded-lg border-2 border-foreground/30 bg-muted/20">
              <div className="space-y-0.5">
                <span className="text-xs font-black uppercase block text-foreground">
                  Trạng thái mở đề thi
                </span>
                <span className="text-[11px] font-medium text-muted-foreground">
                  {isActive
                    ? "Bài thi đang MỞ - Thí sinh có thể truy cập làm bài"
                    : "Bài thi đang ĐÓNG - Thí sinh truy cập sẽ nhận thông báo đã kết thúc"}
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
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {[
                  { label: "15 phút", val: 15 },
                  { label: "30 phút", val: 30 },
                  { label: "45 phút", val: 45 },
                  { label: "60 phút", val: 60 },
                  { label: "Không giới hạn", val: 0 },
                  { label: "Tùy chỉnh", val: -1 },
                ].map((t) => {
                  const isSelected = isCustomTime
                    ? t.val === -1
                    : timeLimitMinutes === t.val;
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
                          ? "bg-primary text-black font-black shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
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
                      Hệ thống tự động ghi lại số lần và thời gian thí sinh rời
                      tab. Giáo viên có thể xem timeline vi phạm để quyết định
                      hợp lệ, trừ điểm hoặc hủy bài.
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
                        onChange={(e) => setMaxTabSwitchesInput(e.target.value)}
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
                disabled={isSaving}
                className="bg-primary text-black font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
              >
                <Save className="mr-1.5 h-4 w-4" />
                {isSaving ? "Đang lưu..." : "Lưu cài đặt bài kiểm tra"}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
