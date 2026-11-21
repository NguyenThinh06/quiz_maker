"use client";

import * as React from "react";
import Link from "next/link";
import {
  FileText,
  Clock,
  Users,
  Trophy,
  Play,
  Check,
  Trash2,
  Share2,
  Calendar,
  Edit3,
  Lock,
  EyeOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EditExamDialog } from "./edit-exam-dialog";
import { toast } from "sonner";

export interface ExamItem {
  id: string;
  shareCode: string;
  title: string;
  description: string | null;
  questionCount: number;
  timeLimitMinutes: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showResultsMode?: string;
  maxAttempts?: number | null;
  accessCode?: string | null;
  showRanking?: boolean;
  isActive: boolean;
  createdAt: string | Date;
  _count?: {
    attempts: number;
  };
}

interface LibraryExamsListProps {
  libraryId: string;
  exams: ExamItem[];
  onExamDeleted?: (examId: string) => void;
  onOpenCreateExam?: () => void;
  onExamUpdated?: () => void;
}

export function LibraryExamsList({
  exams,
  onExamDeleted,
  onOpenCreateExam,
  onExamUpdated,
}: LibraryExamsListProps) {
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [editingExamId, setEditingExamId] = React.useState<string | null>(null);

  const handleCopyLink = async (shareCode: string, examId: string) => {
    try {
      const url = `${window.location.origin}/exam/${shareCode}`;
      await navigator.clipboard.writeText(url);
      setCopiedId(examId);
      toast.success("Đã sao chép link chia sẻ!");
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      toast.error("Không thể sao chép liên kết.");
    }
  };

  const handleDeleteExam = async (examId: string) => {
    if (
      !confirm(
        "Bạn có chắc chắn muốn xóa bài kiểm tra này? Toàn bộ kết quả và bảng xếp hạng của bài thi này sẽ bị xóa.",
      )
    ) {
      return;
    }

    setDeletingId(examId);
    try {
      const res = await fetch(`/api/exams/${examId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Không thể xóa bài kiểm tra.");
      }
      toast.success("Đã xóa bài kiểm tra thành công.");
      if (onExamDeleted) {
        onExamDeleted(examId);
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Đã có lỗi xảy ra khi xóa.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  if (exams.length === 0) {
    return (
      <div className="rounded-xl border-2 border-dashed border-foreground/30 bg-muted/20 p-8 text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border-2 border-foreground bg-primary/20">
          <FileText className="h-6 w-6 text-foreground" />
        </div>
        <div>
          <h4 className="font-black uppercase text-base text-foreground">
            Chưa có bài kiểm tra nào được tạo
          </h4>
          <p className="text-xs font-semibold text-muted-foreground mt-1 max-w-md mx-auto">
            Bạn có thể tạo các bài kiểm tra với số câu hỏi và thời gian tùy
            chỉnh từ thư viện này để tự luyện thi hoặc chia sẻ cho học sinh.
          </p>
        </div>
        {onOpenCreateExam && (
          <Button
            type="button"
            onClick={onOpenCreateExam}
            className="bg-primary text-black font-black uppercase text-xs border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
          >
            Tạo bài kiểm tra đầu tiên
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {exams.map((exam) => {
          const attemptCount = exam._count?.attempts ?? 0;
          const createdDate = new Date(exam.createdAt).toLocaleDateString(
            "vi-VN",
            {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
            },
          );

          return (
            <div
              key={exam.id}
              className="rounded-xl border-3 border-foreground bg-card p-5 shadow-[4px_4px_0px_hsl(var(--shadow-color))] space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/exam/${exam.shareCode}/edit`}>
                    <h4
                      className="font-black text-lg uppercase tracking-tight text-foreground line-clamp-1 cursor-pointer hover:text-primary transition-colors"
                      title="Bấm vào bài kiểm tra để mở trang xem & sửa danh sách câu hỏi"
                    >
                      {exam.title}
                    </h4>
                  </Link>
                  <Badge
                    variant="outline"
                    className="border-2 border-foreground font-mono font-black text-xs shrink-0"
                  >
                    #{exam.shareCode}
                  </Badge>
                </div>

                {/* Metadata badges */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {!exam.isActive && (
                    <span className="inline-flex items-center gap-1 rounded border border-destructive bg-destructive/20 px-2 py-0.5 text-xs font-black text-destructive">
                      Đã đóng
                    </span>
                  )}

                  <span className="inline-flex items-center gap-1 rounded border border-foreground bg-primary/20 px-2 py-0.5 text-xs font-bold text-foreground">
                    <FileText className="h-3 w-3" />
                    {exam.questionCount} câu hỏi
                  </span>

                  <span className="inline-flex items-center gap-1 rounded border border-foreground bg-muted px-2 py-0.5 text-xs font-bold text-foreground">
                    <Clock className="h-3 w-3" />
                    {exam.timeLimitMinutes > 0
                      ? `${exam.timeLimitMinutes} phút`
                      : "Không giới hạn"}
                  </span>

                  <span className="inline-flex items-center gap-1 rounded border border-foreground bg-muted px-2 py-0.5 text-xs font-bold text-foreground">
                    <Users className="h-3 w-3" />
                    {attemptCount} lượt nộp
                  </span>

                  {exam.accessCode && (
                    <span className="inline-flex items-center gap-1 rounded border border-foreground bg-muted px-2 py-0.5 text-xs font-bold text-foreground">
                      <Lock className="h-3 w-3" /> Có mật mã
                    </span>
                  )}

                  {exam.showResultsMode === "SCORE_ONLY" && (
                    <span className="inline-flex items-center gap-1 rounded border border-foreground bg-muted px-2 py-0.5 text-xs font-bold text-foreground">
                      <EyeOff className="h-3 w-3" /> Chỉ xem điểm
                    </span>
                  )}

                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground ml-auto">
                    <Calendar className="h-3 w-3" />
                    {createdDate}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-3 border-t-2 border-foreground/15">
                <div className="grid grid-cols-3 gap-2">
                  {/* Nút Làm bài / Làm lại */}
                  <Button
                    asChild
                    size="sm"
                    className="bg-primary text-black font-black uppercase text-xs border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
                  >
                    <Link href={`/exam/${exam.shareCode}`}>
                      <Play className="mr-1 h-3.5 w-3.5 fill-current" />
                      Làm bài
                    </Link>
                  </Button>

                  {/* Nút Sửa đề & Cài đặt */}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setEditingExamId(exam.id)}
                    className="border-2 border-foreground font-bold text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent"
                  >
                    <Edit3 className="mr-1 h-3.5 w-3.5 text-primary" />
                    Sửa đề
                  </Button>

                  {/* Nút Bảng xếp hạng */}
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="border-2 border-foreground font-bold text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent"
                  >
                    <Link href={`/exam/${exam.shareCode}/ranking`}>
                      <Trophy className="mr-1 h-3.5 w-3.5 text-amber-500" />
                      Xếp hạng ({attemptCount})
                    </Link>
                  </Button>
                </div>

                <div className="flex items-center gap-2">
                  {/* Nút Sao chép Link */}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopyLink(exam.shareCode, exam.id)}
                    className="flex-1 border-2 border-foreground font-bold text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                  >
                    {copiedId === exam.id ? (
                      <>
                        <Check className="mr-1.5 h-3.5 w-3.5 text-success" /> Đã
                        chép link
                      </>
                    ) : (
                      <>
                        <Share2 className="mr-1.5 h-3.5 w-3.5" /> Sao chép link
                      </>
                    )}
                  </Button>

                  {/* Nút Xóa bài kiểm tra */}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={deletingId === exam.id}
                    onClick={() => handleDeleteExam(exam.id)}
                    className="border-2 border-transparent text-destructive hover:border-destructive hover:bg-destructive/10 font-bold text-xs px-2.5"
                    title="Xóa bài kiểm tra này"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="sr-only">Xóa</span>
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {editingExamId && (
        <EditExamDialog
          open={Boolean(editingExamId)}
          onOpenChange={(open) => !open && setEditingExamId(null)}
          examId={editingExamId}
          onExamUpdated={() => {
            if (onExamUpdated) onExamUpdated();
          }}
        />
      )}
    </div>
  );
}
