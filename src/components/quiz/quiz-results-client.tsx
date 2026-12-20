"use client";

import * as React from "react";
import Link from "next/link";
import {
  Trophy,
  CheckCircle2,
  XCircle,
  RotateCcw,
  ArrowLeft,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { AttemptDetailResult } from "@/services/results.service";
import { parseTrueFalseMap } from "@/lib/quiz/scoring";
import { ImageLightbox } from "@/components/ui/image-lightbox";
import { MathText } from "@/components/math/math-text";
import { InlineBlankQuestion } from "@/components/question/inline-blank-question";
import { DragDropQuestion } from "@/components/question/drag-drop-question";

interface QuizResultsClientProps {
  result: AttemptDetailResult;
  isLoggedIn?: boolean;
}

export function QuizResultsClient({
  result,
  isLoggedIn = true,
}: QuizResultsClientProps) {
  const [filterMode, setFilterMode] = React.useState<
    "all" | "wrong" | "correct"
  >("all");

  const filteredAnswers = React.useMemo(() => {
    if (filterMode === "wrong") {
      return result.answers.filter((a) => !a.isCorrect);
    }
    if (filterMode === "correct") {
      return result.answers.filter((a) => a.isCorrect);
    }
    return result.answers;
  }, [result.answers, filterMode]);

  const isPassed = result.percentage >= 50;

  return (
    <div className="mx-auto flex min-h-svh max-w-5xl flex-col px-4 py-8 sm:px-8">
      {/* Teacher viewing student result banner */}
      {result.isExamCreator && (
        <div className="mb-6 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border-3 border-foreground bg-amber-400/25 p-4 shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
          <div className="flex items-center gap-3">
            <span className="text-2xl">👨‍🏫</span>
            <div>
              <h3 className="font-black uppercase tracking-tight text-foreground text-sm sm:text-base">
                Chế độ Giáo viên / Người tạo đề thi
              </h3>
              <p className="text-xs font-semibold text-muted-foreground">
                Đang xem bài làm của học sinh:{" "}
                <strong className="text-foreground">
                  {result.guestName || "Thí sinh"}
                </strong>
                {result.examTitle ? ` • ${result.examTitle}` : ""}
              </p>
            </div>
          </div>
          {result.examShareCode && (
            <Button
              asChild
              size="sm"
              variant="outline"
              className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            >
              <Link href={`/exam/${result.examShareCode}/ranking`}>
                <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Quay lại Xếp hạng
              </Link>
            </Button>
          )}
        </div>
      )}

      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b-3 border-foreground pb-4">
        <div>
          {!result.examShareCode && (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))] mb-2"
            >
              <Link
                href={isLoggedIn ? `/library/${result.libraryId}` : "/explore"}
              >
                <ArrowLeft className="mr-1.5 h-4 w-4" />{" "}
                {isLoggedIn ? "Về thư viện" : "Khám phá đề thi"}
              </Link>
            </Button>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
              {result.examTitle
                ? `Kết quả bài kiểm tra: ${result.examTitle}`
                : `Kết quả bài làm: ${result.libraryName}`}
            </h1>
            {result.guestName && (
              <Badge className="bg-primary text-black border-2 border-foreground font-bold uppercase">
                {result.isExamCreator
                  ? `Học sinh: ${result.guestName}`
                  : result.guestName}
              </Badge>
            )}
          </div>
          {result.libraryTopic && (
            <p className="text-xs sm:text-sm font-semibold text-muted-foreground">
              Chủ đề: {result.libraryTopic}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          {result.examShareCode ? (
            <>
              <Button
                asChild
                variant="outline"
                className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                <Link href={`/exam/${result.examShareCode}/ranking`}>
                  <Trophy className="mr-2 h-4 w-4" /> Bảng xếp hạng
                </Link>
              </Button>
              {result.allowRetake !== false && (
                <Button
                  asChild
                  className="bg-primary text-black font-black uppercase border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
                >
                  <Link href={`/exam/${result.examShareCode}`}>
                    <RotateCcw className="mr-2 h-4 w-4" /> Làm lại bài thi
                  </Link>
                </Button>
              )}
              <Button
                asChild
                variant="outline"
                className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                <Link href="/">
                  <ArrowLeft className="mr-2 h-4 w-4" /> Về trang chủ
                </Link>
              </Button>
            </>
          ) : (
            <>
              <Button
                asChild
                className="bg-primary text-black font-black uppercase border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
              >
                <Link href={`/quiz/take/${result.libraryId}`}>
                  <RotateCcw className="mr-2 h-4 w-4" /> Làm lại bài này
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                <Link href="/">
                  <ArrowLeft className="mr-2 h-4 w-4" /> Về trang chủ
                </Link>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Disqualified / Invalid banner */}
      {result.reviewStatus === "INVALID" && (
        <div className="mb-6 rounded-xl border-3 border-destructive bg-destructive/15 p-4 sm:p-5 shadow-[4px_4px_0px_#ef4444] space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-2xl">⛔</span>
            <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-destructive">
              Bài thi không hợp lệ / Đã bị loại khỏi Bảng xếp hạng
            </h3>
          </div>
          <p className="text-xs sm:text-sm font-semibold text-foreground">
            Bài làm đã bị giáo viên/người tổ chức đánh dấu không hợp lệ (do vi
            phạm quy định chuyển tab hoặc quy chế phòng thi). Kết quả bài thi
            này không được công nhận và không xuất hiện trên Bảng xếp hạng.
          </p>
          {result.reviewNote && (
            <div className="rounded border-2 border-destructive/40 bg-card p-3 text-xs font-semibold text-foreground">
              <strong className="text-destructive uppercase">
                Lý do từ giáo viên:
              </strong>{" "}
              {result.reviewNote}
            </div>
          )}
        </div>
      )}

      {/* Penalized banner */}
      {result.reviewStatus === "PENALIZED" && (
        <div className="mb-6 rounded-xl border-3 border-amber-500 bg-amber-500/15 p-4 sm:p-5 shadow-[4px_4px_0px_#f59e0b] space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-2xl">⚠️</span>
            <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-amber-600">
              Bài thi bị trừ {result.penaltyPoints ?? 0} điểm vi phạm
            </h3>
          </div>
          <p className="text-xs sm:text-sm font-semibold text-foreground">
            Hệ thống ghi nhận bạn đã rời tab thi {result.tabSwitchCount ?? 0}{" "}
            lần. Giáo viên đã quyết định áp dụng hình thức trừ điểm vi phạm.
            {result.originalScore !== undefined &&
              result.originalScore !== null && (
                <span>
                  {" "}
                  (Điểm gốc ban đầu: <strong>{result.originalScore}đ</strong> →
                  Điểm sau khi trừ: <strong>{result.score}đ</strong>).
                </span>
              )}
          </p>
          {result.reviewNote && (
            <div className="rounded border-2 border-amber-500/40 bg-card p-3 text-xs font-semibold text-foreground">
              <strong className="text-amber-600 uppercase">
                Ghi chú từ giáo viên:
              </strong>{" "}
              {result.reviewNote}
            </div>
          )}
        </div>
      )}

      {/* Suspicious banner */}
      {result.reviewStatus === "SUSPICIOUS" && (
        <div className="mb-6 rounded-xl border-3 border-amber-400 bg-amber-400/15 p-4 sm:p-5 shadow-[4px_4px_0px_#f59e0b] space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="text-2xl">⚠️</span>
            <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-amber-600">
              Bài thi đang trong diện xem xét (Nghi vấn rời tab)
            </h3>
          </div>
          <p className="text-xs sm:text-sm font-semibold text-foreground">
            Hệ thống phát hiện bạn đã rời màn hình bài thi{" "}
            {result.tabSwitchCount ?? 0} lần trong thời gian làm bài. Kết quả
            bài thi có thể được giáo viên xét duyệt hoặc trừ điểm vi phạm.
          </p>
        </div>
      )}

      {/* Score Overview Card */}
      <Card className="mb-8 border-3 border-foreground bg-card shadow-[5px_5px_0px_hsl(var(--shadow-color))]">
        <CardContent className="p-6 sm:p-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            {/* Big Score Block */}
            <div className="flex flex-col items-center justify-center border-b-2 md:border-b-0 md:border-r-2 border-foreground pb-6 md:pb-0 md:pr-6 text-center">
              <div className="flex items-center gap-2 mb-2">
                <Trophy
                  className={`h-7 w-7 ${
                    result.reviewStatus === "INVALID"
                      ? "text-destructive"
                      : isPassed
                        ? "text-warning fill-warning"
                        : "text-muted-foreground"
                  }`}
                />
                <span className="text-xs font-black uppercase tracking-wider">
                  Điểm số chung
                </span>
              </div>
              <div className="text-5xl sm:text-6xl font-black tracking-tight">
                {result.reviewStatus === "INVALID" ? (
                  <span className="text-destructive text-4xl sm:text-5xl">
                    0
                  </span>
                ) : (
                  result.score
                )}
                <span className="text-2xl font-bold text-muted-foreground">
                  /10
                </span>
              </div>
              {result.reviewStatus === "PENALIZED" &&
                result.originalScore !== undefined &&
                result.originalScore !== null && (
                  <div className="text-xs font-bold text-muted-foreground line-through mt-1">
                    Điểm gốc: {result.originalScore}đ (-{result.penaltyPoints}
                    đ)
                  </div>
                )}
              <Badge
                className={`mt-3 font-black text-xs uppercase border-2 border-foreground ${
                  result.reviewStatus === "INVALID"
                    ? "bg-destructive text-white"
                    : isPassed
                      ? "bg-success text-black"
                      : "bg-destructive text-white"
                }`}
              >
                {result.reviewStatus === "INVALID"
                  ? "Bị hủy kết quả"
                  : isPassed
                    ? "Đạt yêu cầu"
                    : "Cần ôn tập thêm"}{" "}
                ({result.percentage}%)
              </Badge>
            </div>

            {/* Statistics */}
            <div className="space-y-4 md:col-span-2">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="border-2 border-foreground bg-success/15 p-3 shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                  <span className="block text-xs font-bold text-muted-foreground">
                    Số câu đúng
                  </span>
                  <span className="text-xl sm:text-2xl font-black text-success">
                    {result.correctCount} / {result.totalQuestions}
                  </span>
                </div>
                <div className="border-2 border-foreground bg-destructive/15 p-3 shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                  <span className="block text-xs font-bold text-muted-foreground">
                    Số câu sai
                  </span>
                  <span className="text-xl sm:text-2xl font-black text-destructive">
                    {result.incorrectCount} / {result.totalQuestions}
                  </span>
                </div>
                <div className="border-2 border-foreground bg-secondary/30 p-3 shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                  <span className="block text-xs font-bold text-muted-foreground">
                    Thời gian làm
                  </span>
                  <span className="text-xl sm:text-2xl font-black">
                    {Math.floor(result.durationSeconds / 60)}p{" "}
                    {result.durationSeconds % 60}s
                  </span>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold mb-1.5">
                  <span>Tỉ lệ chính xác</span>
                  <span>{result.percentage}%</span>
                </div>
                <Progress
                  value={result.percentage}
                  className="h-3 border-2 border-foreground"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detail Table & Filter Controls */}
      {result.showResultsMode === "SCORE_ONLY" && !result.isExamCreator ? (
        <div className="rounded-xl border-3 border-foreground bg-muted/60 p-8 text-center space-y-3 shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border-2 border-foreground bg-primary/20">
            <BookOpen className="h-6 w-6 text-foreground" />
          </div>
          <h3 className="text-lg font-black uppercase text-foreground">
            Chi tiết đáp án được ẩn theo cài đặt bài thi
          </h3>
          <p className="text-xs font-semibold text-muted-foreground max-w-lg mx-auto">
            Người ra đề đã thiết lập chế độ bảo mật &quot;Chỉ xem điểm số&quot;.
            Đáp án chi tiết và giải thích đã được ẩn để đảm bảo tính công bằng
            và bảo mật cho đề thi.
          </p>
        </div>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-foreground pb-3">
            <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              Chi tiết từng câu hỏi ({filteredAnswers.length})
            </h2>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={filterMode === "all" ? "default" : "outline"}
                onClick={() => setFilterMode("all")}
                className={`font-bold border-2 border-foreground text-xs ${
                  filterMode === "all" ? "bg-primary text-black" : ""
                }`}
              >
                Tất cả ({result.answers.length})
              </Button>
              <Button
                size="sm"
                variant={filterMode === "wrong" ? "default" : "outline"}
                onClick={() => setFilterMode("wrong")}
                className={`font-bold border-2 border-foreground text-xs ${
                  filterMode === "wrong" ? "bg-destructive text-white" : ""
                }`}
              >
                <XCircle className="mr-1 h-3.5 w-3.5" />
                Câu sai ({result.incorrectCount})
              </Button>
              <Button
                size="sm"
                variant={filterMode === "correct" ? "default" : "outline"}
                onClick={() => setFilterMode("correct")}
                className={`font-bold border-2 border-foreground text-xs ${
                  filterMode === "correct" ? "bg-success text-black" : ""
                }`}
              >
                <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                Câu đúng ({result.correctCount})
              </Button>
            </div>
          </div>

          {/* Question Details List */}
          {filteredAnswers.length === 0 ? (
            <Card className="border-2 border-foreground p-8 text-center bg-card">
              <p className="font-bold text-muted-foreground">
                Không có câu hỏi nào trong danh mục lọc này.
              </p>
            </Card>
          ) : (
            <div className="space-y-4">
              {filteredAnswers.map((item, idx) => {
                const maxPoints = item.points ?? 1.0;
                const earnedPoints =
                  item.earnedPoints ?? (item.isCorrect ? maxPoints : 0);
                const isPartial = earnedPoints > 0 && earnedPoints < maxPoints;

                return (
                  <Card
                    key={item.questionId}
                    className={`border-3 border-foreground p-5 shadow-[3px_3px_0px_hsl(var(--shadow-color))] ${
                      item.isCorrect
                        ? "bg-card"
                        : isPartial
                          ? "bg-amber-400/10"
                          : "bg-destructive/5"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-black text-xs uppercase px-2 py-0.5 border border-foreground bg-muted">
                          Câu #{idx + 1}
                        </span>
                        {item.isCorrect ? (
                          <Badge className="bg-success text-black border border-foreground font-black text-xs uppercase">
                            <CheckCircle2 className="mr-1 h-3 w-3" /> Đúng (+
                            {earnedPoints}đ)
                          </Badge>
                        ) : isPartial ? (
                          <Badge className="bg-amber-300 text-black border border-foreground font-black text-xs uppercase">
                            Đúng 1 phần (+{earnedPoints}đ)
                          </Badge>
                        ) : (
                          <Badge className="bg-destructive text-white border border-foreground font-black text-xs uppercase">
                            <XCircle className="mr-1 h-3 w-3" /> Sai (0đ)
                          </Badge>
                        )}
                        <Badge
                          variant="outline"
                          className="border border-foreground font-bold text-xs"
                        >
                          {item.questionType === "SHORT_ANSWER"
                            ? "Điền đáp án"
                            : item.questionType === "FILL_IN_BLANK"
                              ? "Điền ô trống"
                              : item.questionType === "DRAG_AND_DROP"
                                ? "Kéo thả"
                                : item.questionType === "TRUE_FALSE"
                                  ? "Đúng / Sai"
                                  : "Trắc nghiệm"}
                        </Badge>
                      </div>

                      <span className="font-mono font-black text-xs sm:text-sm text-foreground">
                        {earnedPoints} / {maxPoints} điểm
                      </span>
                    </div>

                    {item.questionType === "FILL_IN_BLANK" ? (
                      <div className="mb-4">
                        <InlineBlankQuestion
                          text={item.questionText}
                          mode="review"
                          value={item.selectedAnswer || ""}
                          correctAnswer={item.correctAnswer || ""}
                          className="text-base"
                        />
                      </div>
                    ) : item.questionType === "DRAG_AND_DROP" ? (
                      <div className="mb-4">
                        <DragDropQuestion
                          text={item.questionText}
                          options={item.options}
                          mode="review"
                          value={item.selectedAnswer || ""}
                          correctAnswer={item.correctAnswer || ""}
                          className="text-base"
                        />
                      </div>
                    ) : (
                      <p className="font-bold text-base mb-4 leading-snug">
                        <MathText content={item.questionText} />
                      </p>
                    )}

                    {item.questionImageUrl && (
                      <div className="mb-4">
                        <ImageLightbox
                          src={item.questionImageUrl}
                          alt={item.questionText}
                        />
                      </div>
                    )}

                    {/* Rendering based on Question Type */}
                    {item.questionType === "FILL_IN_BLANK" ||
                    item.questionType ===
                      "DRAG_AND_DROP" ? null : item.questionType ===
                      "SHORT_ANSWER" ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                        <div
                          className={`p-3 border-2 border-foreground rounded ${
                            item.isCorrect
                              ? "bg-success/20 border-foreground"
                              : "bg-destructive/15 border-destructive"
                          }`}
                        >
                          <span className="text-xs font-black uppercase block text-muted-foreground mb-1">
                            Câu trả lời của bạn:
                          </span>
                          <span className="font-bold text-sm">
                            {item.selectedAnswer || "(Chưa trả lời)"}
                          </span>
                        </div>
                        <div className="p-3 border-2 border-foreground rounded bg-success/20">
                          <span className="text-xs font-black uppercase block text-foreground font-bold mb-1">
                            Đáp án đúng chuẩn:
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {item.correctAnswer.split("|").map((ans, i) => (
                              <Badge
                                key={i}
                                className="bg-primary text-black border border-foreground font-mono font-bold text-xs"
                              >
                                <MathText content={ans.trim()} />
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : item.questionType === "TRUE_FALSE" &&
                      item.options.length > 2 ? (
                      (() => {
                        const userTfMap = parseTrueFalseMap(
                          item.selectedAnswer || "",
                        );
                        const correctTfMap = parseTrueFalseMap(
                          item.correctAnswer || "",
                        );

                        return (
                          <div className="space-y-2 mb-3">
                            {item.options.map((opt) => {
                              const subKey = opt.id.toLowerCase();
                              const userVal = userTfMap[subKey];
                              const correctVal = correctTfMap[subKey];
                              const isSubCorrect =
                                userVal !== undefined && userVal === correctVal;

                              return (
                                <div
                                  key={opt.id}
                                  className={`p-3 border-2 border-foreground rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                                    isSubCorrect
                                      ? "bg-success/15"
                                      : "bg-destructive/10"
                                  }`}
                                >
                                  <div className="flex items-start gap-2 flex-1">
                                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-foreground bg-foreground text-[11px] font-black text-background uppercase mt-0.5">
                                      {opt.id}
                                    </span>
                                    <span className="text-xs sm:text-sm font-semibold">
                                      <MathText content={opt.text} />
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0 text-xs font-bold">
                                    <span className="text-muted-foreground">
                                      Bạn chọn:{" "}
                                      <strong className="text-foreground">
                                        {userVal === undefined
                                          ? "Chưa chọn"
                                          : userVal
                                            ? "Đúng"
                                            : "Sai"}
                                      </strong>
                                    </span>
                                    <span>•</span>
                                    <span className="text-foreground">
                                      Đáp án:{" "}
                                      <strong className="text-success font-black">
                                        {correctVal ? "Đúng" : "Sai"}
                                      </strong>
                                    </span>
                                    {isSubCorrect ? (
                                      <CheckCircle2 className="h-4 w-4 text-success" />
                                    ) : (
                                      <XCircle className="h-4 w-4 text-destructive" />
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                        {item.options.map((opt) => {
                          const isSelected = item.selectedAnswer === opt.id;
                          const isCorrect = item.correctAnswer === opt.id;

                          let bgClass = "bg-background";
                          if (isCorrect) {
                            bgClass = "bg-success/25 border-success font-bold";
                          } else if (isSelected && !isCorrect) {
                            bgClass =
                              "bg-destructive/20 border-destructive line-through font-bold";
                          }

                          return (
                            <div
                              key={opt.id}
                              className={`p-2.5 border-2 border-foreground text-xs sm:text-sm flex items-center justify-between ${bgClass}`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="font-black px-1.5 py-0.5 border border-foreground bg-muted text-xs">
                                  {opt.id}
                                </span>
                                <span>
                                  <MathText content={opt.text} />
                                </span>
                              </div>
                              {isCorrect && (
                                <span className="text-xs font-black text-success uppercase">
                                  Đáp án đúng
                                </span>
                              )}
                              {isSelected && !isCorrect && (
                                <span className="text-xs font-black text-destructive uppercase">
                                  Đã chọn
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {item.explanation && (
                      <div className="mt-3 border-t-2 border-foreground/20 pt-2 text-xs font-medium text-muted-foreground italic">
                        <strong>Giải thích:</strong>{" "}
                        <MathText content={item.explanation} />
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
