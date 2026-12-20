"use client";

import * as React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  extractBlankIds,
  formatBlankAnswerMap,
  parseBlankAnswerMap,
} from "@/lib/quiz/scoring";
import { InlineBlankQuestion } from "@/components/question/inline-blank-question";
import {
  DragChipOption,
  DragDropQuestion,
} from "@/components/question/drag-drop-question";

interface TsaBlankEditorProps {
  type: "FILL_IN_BLANK" | "DRAG_AND_DROP";
  questionText: string;
  options: DragChipOption[];
  correctAnswer: string;
  onOptionsChange: (options: DragChipOption[]) => void;
  onCorrectAnswerChange: (formattedAnswer: string) => void;
  onInsertPlaceholder: (placeholder: string) => void;
}

export function TsaBlankEditor({
  type,
  questionText,
  options,
  correctAnswer,
  onOptionsChange,
  onCorrectAnswerChange,
  onInsertPlaceholder,
}: TsaBlankEditorProps) {
  const blankIds = React.useMemo(
    () => extractBlankIds(questionText),
    [questionText],
  );
  const answerMap = React.useMemo(
    () => parseBlankAnswerMap(correctAnswer),
    [correctAnswer],
  );

  const nextBlankNumber = React.useMemo(() => {
    if (blankIds.length === 0) return 1;
    const nums = blankIds
      .map((id) => Number(id))
      .filter((n) => Number.isFinite(n));
    return nums.length > 0 ? Math.max(...nums) + 1 : blankIds.length + 1;
  }, [blankIds]);

  const handleBlankAnswerChange = (blankId: string, val: string) => {
    const nextMap: Record<string, string> = { ...answerMap, [blankId]: val };
    onCorrectAnswerChange(formatBlankAnswerMap(nextMap));
  };

  const handleAddChip = () => {
    const existingNums = options
      .map((o) => Number(o.id))
      .filter((n) => Number.isFinite(n));
    const nextId =
      existingNums.length > 0
        ? String(Math.max(...existingNums) + 1)
        : String(options.length + 1);
    onOptionsChange([...options, { id: nextId, text: "" }]);
  };

  const handleUpdateChip = (idx: number, nextText: string) => {
    const updated = options.map((opt, i) =>
      i === idx ? { ...opt, text: nextText } : opt,
    );
    onOptionsChange(updated);
  };

  const handleRemoveChip = (idx: number) => {
    const removed = options[idx];
    const updated = options.filter((_, i) => i !== idx);
    onOptionsChange(updated);
    if (removed) {
      const nextMap: Record<string, string> = { ...answerMap };
      for (const [k, v] of Object.entries(nextMap)) {
        if (v.toLowerCase() === removed.id.toLowerCase()) {
          delete nextMap[k];
        }
      }
      onCorrectAnswerChange(formatBlankAnswerMap(nextMap));
    }
  };

  return (
    <div className="space-y-4 rounded-lg border-2 border-foreground bg-muted/30 p-3 sm:p-4">
      {/* Helper toolbar to insert placeholders */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/20 pb-3">
        <div className="space-y-0.5">
          <p className="text-xs font-black uppercase tracking-wider text-foreground">
            {type === "FILL_IN_BLANK"
              ? "Cấu hình ô trống điền đáp án"
              : "Cấu hình thẻ kéo thả & đáp án từng ô"}
          </p>
          <p className="text-[11px] font-medium text-muted-foreground">
            Dùng ký hiệu <code className="font-mono font-bold">{`{{1}}`}</code>,{" "}
            <code className="font-mono font-bold">{`{{2}}`}</code> bên ngoài{" "}
            <code className="font-mono font-bold">$...$</code> tại vị trí cần
            tạo ô trống.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          onClick={() => onInsertPlaceholder(`{{${nextBlankNumber}}}`)}
          className="h-8 border-2 border-foreground bg-primary text-black font-black text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 cursor-pointer"
        >
          <Plus className="mr-1 h-3.5 w-3.5" />
          Chèn ô {`{{${nextBlankNumber}}}`}
        </Button>
      </div>

      {/* Drag & Drop option bank editor */}
      {type === "DRAG_AND_DROP" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-xs font-black uppercase">
              Ngân hàng thẻ kéo thả ({options.length} thẻ)
            </Label>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleAddChip}
              className="h-7 border-2 border-foreground text-[11px] font-black cursor-pointer"
            >
              <Plus className="mr-1 h-3 w-3" /> Thêm thẻ
            </Button>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Có thể thêm nhiều thẻ hơn số ô trống để làm thẻ nhiễu.
          </p>
          <div className="space-y-2">
            {options.map((opt, idx) => (
              <div key={opt.id} className="flex items-center gap-2">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded border-2 border-foreground bg-card text-xs font-black">
                  {opt.id}
                </span>
                <Input
                  value={opt.text}
                  onChange={(e) => handleUpdateChip(idx, e.target.value)}
                  placeholder={`Nội dung thẻ ${opt.id} (hỗ trợ $LaTeX$)...`}
                  className="h-9 border-2 border-foreground bg-card text-sm font-medium"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => handleRemoveChip(idx)}
                  aria-label={`Xóa thẻ ${opt.id}`}
                  className="h-9 w-9 shrink-0 text-destructive hover:bg-destructive/15 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Per-blank answer mapping */}
      <div className="space-y-2">
        <Label className="text-xs font-black uppercase">
          Đáp án đúng cho từng ô trống ({blankIds.length} ô được phát hiện)
        </Label>
        {blankIds.length === 0 ? (
          <p className="rounded border-2 border-dashed border-foreground/40 bg-card px-3 py-2 text-xs font-semibold text-muted-foreground">
            Chưa có ô trống nào trong nội dung câu hỏi. Hãy bấm{" "}
            <strong>&ldquo;Chèn ô {`{{1}}`}&rdquo;</strong> để thêm ô trống.
          </p>
        ) : type === "FILL_IN_BLANK" ? (
          <div className="space-y-2">
            {blankIds.map((blankId) => (
              <div key={blankId} className="flex items-center gap-2">
                <span className="inline-flex h-9 shrink-0 items-center rounded border-2 border-foreground bg-secondary/40 px-2.5 text-xs font-black">
                  Ô {`{{${blankId}}}`}
                </span>
                <Input
                  value={answerMap[blankId] ?? ""}
                  onChange={(e) =>
                    handleBlankAnswerChange(blankId, e.target.value)
                  }
                  placeholder="Nhập đáp án đúng (ngăn cách bằng | nếu nhiều đáp án)"
                  className="h-9 border-2 border-foreground bg-card text-sm font-medium"
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {blankIds.map((blankId) => {
              const selectedId = answerMap[blankId] ?? "";
              const takenByOthers = new Set(
                Object.entries(answerMap)
                  .filter(([k, v]) => k !== blankId && Boolean(v))
                  .map(([, v]) => v.toLowerCase()),
              );

              return (
                <div key={blankId} className="flex items-center gap-2">
                  <span className="inline-flex h-9 shrink-0 items-center rounded border-2 border-foreground bg-secondary/40 px-2.5 text-xs font-black">
                    Ô {`{{${blankId}}}`}
                  </span>
                  <select
                    value={selectedId}
                    onChange={(e) =>
                      handleBlankAnswerChange(blankId, e.target.value)
                    }
                    className="h-9 flex-1 rounded-md border-2 border-foreground bg-card px-2.5 text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="">-- Chọn thẻ đúng --</option>
                    {options.map((opt) => {
                      const isTaken = takenByOthers.has(opt.id.toLowerCase());
                      return (
                        <option key={opt.id} value={opt.id} disabled={isTaken}>
                          [{opt.id}] {opt.text || "(Chưa nhập nội dung)"}
                          {isTaken ? " (Đã dùng)" : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Live Preview */}
      {blankIds.length > 0 && (
        <div className="space-y-1.5 border-t border-foreground/20 pt-3">
          <Label className="text-[11px] font-black uppercase text-muted-foreground">
            Xem trước câu hỏi
          </Label>
          <div className="rounded border-2 border-foreground bg-card p-3">
            {type === "FILL_IN_BLANK" ? (
              <InlineBlankQuestion
                text={questionText}
                mode="preview"
                correctAnswer={correctAnswer}
                className="text-sm sm:text-base"
              />
            ) : (
              <DragDropQuestion
                text={questionText}
                options={options}
                mode="preview"
                correctAnswer={correctAnswer}
                className="text-sm sm:text-base"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
