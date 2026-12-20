"use client";

import * as React from "react";
import { CheckCircle2, Edit3, HelpCircle, Trash2 } from "lucide-react";
import { QuestionType } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ImageLightbox } from "@/components/ui/image-lightbox";
import { MathText } from "@/components/math/math-text";
import { InlineBlankQuestion } from "@/components/question/inline-blank-question";
import { DragDropQuestion } from "@/components/question/drag-drop-question";
import { parseTrueFalseMap } from "@/lib/quiz/scoring";
import type {
  QuestionItem,
  QuestionOptionItem,
} from "@/components/library/question-manager-client";

interface QuestionCardProps {
  question: QuestionItem;
  index: number;
  onEdit: (q: QuestionItem) => void;
  onDelete: (q: QuestionItem) => void;
}

export const QuestionCard = React.memo(function QuestionCard({
  question: q,
  index,
  onEdit,
  onDelete,
}: QuestionCardProps) {
  const opts = Array.isArray(q.options)
    ? (q.options as QuestionOptionItem[])
    : [];
  const tfMap =
    q.type === QuestionType.TRUE_FALSE
      ? parseTrueFalseMap(q.correctAnswer)
      : {};

  return (
    <Card className="border-3 border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className="border-2 border-foreground font-black"
            >
              Câu {index + 1}
            </Badge>
            <Badge
              className={`border-2 border-foreground font-bold ${
                q.type === QuestionType.SHORT_ANSWER
                  ? "bg-amber-300 text-black"
                  : q.type === QuestionType.FILL_IN_BLANK
                    ? "bg-orange-300 text-black"
                    : q.type === QuestionType.DRAG_AND_DROP
                      ? "bg-emerald-300 text-black"
                      : q.type === QuestionType.TRUE_FALSE
                        ? "bg-purple-300 text-black"
                        : "bg-info text-black"
              }`}
            >
              {q.type === QuestionType.SHORT_ANSWER
                ? "Điền đáp án ngắn"
                : q.type === QuestionType.FILL_IN_BLANK
                  ? "Điền ô trống"
                  : q.type === QuestionType.DRAG_AND_DROP
                    ? "Kéo thả"
                    : q.type === QuestionType.TRUE_FALSE
                      ? "Đúng / Sai (4 ý chuẩn THPT)"
                      : "Trắc nghiệm"}
            </Badge>
            <Badge
              variant="outline"
              className="border-2 border-foreground bg-primary/20 font-black text-foreground"
            >
              {q.points ?? 1.0} điểm
            </Badge>
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              onClick={() => onEdit(q)}
              className="h-8 w-8 border-2 border-foreground hover:bg-accent"
              title="Sửa câu hỏi"
            >
              <Edit3 className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => onDelete(q)}
              className="h-8 w-8 border-2 border-foreground hover:bg-destructive hover:text-white"
              title="Xóa câu hỏi"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <CardTitle className="mt-3 text-base sm:text-lg font-bold normal-case leading-snug">
          {q.type === QuestionType.FILL_IN_BLANK ? (
            <InlineBlankQuestion
              text={q.text}
              mode="preview"
              correctAnswer={q.correctAnswer}
              className="text-base sm:text-lg"
            />
          ) : q.type === QuestionType.DRAG_AND_DROP ? (
            <DragDropQuestion
              text={q.text}
              options={opts}
              mode="preview"
              correctAnswer={q.correctAnswer}
              className="text-base sm:text-lg"
            />
          ) : (
            <MathText content={q.text} />
          )}
        </CardTitle>
        {q.imageUrl && (
          <div className="mt-3">
            <ImageLightbox src={q.imageUrl} alt={q.text} />
          </div>
        )}
      </CardHeader>

      <CardContent className="pt-2">
        {q.type === QuestionType.FILL_IN_BLANK ||
        q.type === QuestionType.DRAG_AND_DROP ? (
          <p className="text-[11px] font-semibold text-muted-foreground">
            Chấm điểm theo từng ô trống đúng (chia đều tổng điểm câu hỏi).
          </p>
        ) : q.type === QuestionType.SHORT_ANSWER ? (
          <div className="rounded-lg border-2 border-foreground bg-primary/10 p-3.5 space-y-2">
            <span className="text-xs font-black uppercase text-foreground/80 block">
              Đáp án đúng chuẩn:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {q.correctAnswer.split("|").map((ans, i) => (
                <Badge
                  key={i}
                  className="bg-primary text-black border-2 border-foreground font-mono font-bold text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                >
                  <MathText content={ans.trim()} />
                </Badge>
              ))}
            </div>
            {q.correctAnswer.includes("|") && (
              <p className="text-[11px] text-muted-foreground font-medium">
                (Chấp nhận bất kỳ biến thể nào ở trên)
              </p>
            )}
          </div>
        ) : q.type === QuestionType.TRUE_FALSE ? (
          <div className="space-y-2">
            {opts.map((opt) => {
              const isTrue = tfMap[opt.id.toLowerCase()] ?? false;
              return (
                <div
                  key={opt.id}
                  className="flex items-center justify-between gap-3 rounded-lg border-2 border-foreground bg-card p-3 font-medium shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                >
                  <div className="flex items-center gap-2 flex-1">
                    <span className="flex h-7 w-7 items-center justify-center rounded border border-foreground bg-foreground font-black text-background text-xs uppercase shrink-0">
                      {opt.id}
                    </span>
                    <span className="text-sm font-semibold">
                      <MathText content={opt.text} />
                    </span>
                  </div>
                  <Badge
                    className={`border-2 border-foreground font-black uppercase text-xs shrink-0 ${
                      isTrue
                        ? "bg-emerald-400 text-black"
                        : "bg-rose-400 text-white"
                    }`}
                  >
                    {isTrue ? "Đúng" : "Sai"}
                  </Badge>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {opts.map((opt) => {
              const isCorrect = opt.id === q.correctAnswer;
              return (
                <div
                  key={opt.id}
                  className={`flex items-center justify-between rounded border-2 border-foreground p-3 font-medium transition ${
                    isCorrect
                      ? "bg-success/20 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                      : "bg-card hover:bg-muted"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded border border-foreground bg-foreground text-xs font-black text-background shrink-0">
                      {opt.id.toUpperCase()}
                    </span>
                    <span>
                      <MathText content={opt.text} />
                    </span>
                  </div>
                  {isCorrect && (
                    <CheckCircle2 className="h-5 w-5 text-foreground shrink-0" />
                  )}
                </div>
              );
            })}
          </div>
        )}

        {q.explanation && (
          <div className="mt-4 flex items-start gap-2 rounded border-2 border-foreground bg-accent/20 p-3 text-sm text-foreground">
            <HelpCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <strong className="block font-bold">Giải thích:</strong>
              <div className="mt-0.5">
                <MathText content={q.explanation} />
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
});
