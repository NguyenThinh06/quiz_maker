"use client";

import * as React from "react";
import { CheckCircle2, GripVertical, X, XCircle } from "lucide-react";
import { MathText } from "@/components/math/math-text";
import {
  formatBlankAnswerMap,
  isBlankAnswerCorrect,
  parseBlankAnswerMap,
} from "@/lib/quiz/scoring";

export interface DragChipOption {
  id: string;
  text: string;
}

interface DragDropQuestionProps {
  text: string;
  options: DragChipOption[];
  mode: "take" | "review" | "preview";
  value?: string;
  correctAnswer?: string;
  onChange?: (formattedValue: string) => void;
  disabled?: boolean;
  className?: string;
}

const BLANK_SPLIT_REGEX = /(\{\{\d+\}\})/g;
const BLANK_ID_REGEX = /^\{\{(\d+)\}\}$/;

export const DragDropQuestion = React.memo(function DragDropQuestion({
  text,
  options,
  mode,
  value = "",
  correctAnswer = "",
  onChange,
  disabled = false,
  className = "",
}: DragDropQuestionProps) {
  const userMap = React.useMemo(() => parseBlankAnswerMap(value), [value]);
  const correctMap = React.useMemo(
    () => parseBlankAnswerMap(correctAnswer),
    [correctAnswer],
  );
  const segments = React.useMemo(() => text.split(BLANK_SPLIT_REGEX), [text]);

  const [selectedChipId, setSelectedChipId] = React.useState<string | null>(
    null,
  );
  const [draggedChipId, setDraggedChipId] = React.useState<string | null>(null);
  const [dragOverBlankId, setDragOverBlankId] = React.useState<string | null>(
    null,
  );

  const optionById = React.useMemo(() => {
    const map = new Map<string, DragChipOption>();
    for (const opt of options) {
      map.set(opt.id.toLowerCase(), opt);
    }
    return map;
  }, [options]);

  const usedChipIds = React.useMemo(() => {
    const set = new Set<string>();
    const sourceMap = mode === "preview" ? correctMap : userMap;
    for (const val of Object.values(sourceMap)) {
      if (val) set.add(val.toLowerCase());
    }
    return set;
  }, [mode, correctMap, userMap]);

  const placeChipInBlank = (blankId: string, chipId: string) => {
    if (!onChange || disabled) return;
    const nextMap: Record<string, string> = { ...userMap };
    // Remove this chip from any other blank first (each chip used at most once)
    for (const [k, v] of Object.entries(nextMap)) {
      if (v.toLowerCase() === chipId.toLowerCase() && k !== blankId) {
        delete nextMap[k];
      }
    }
    nextMap[blankId] = chipId;
    onChange(formatBlankAnswerMap(nextMap));
    setSelectedChipId(null);
  };

  const clearBlank = (blankId: string) => {
    if (!onChange || disabled) return;
    const nextMap: Record<string, string> = { ...userMap };
    delete nextMap[blankId];
    onChange(formatBlankAnswerMap(nextMap));
  };

  const handleChipClick = (chipId: string) => {
    if (disabled || mode !== "take") return;
    setSelectedChipId((prev) =>
      prev && prev.toLowerCase() === chipId.toLowerCase() ? null : chipId,
    );
  };

  const handleBlankClick = (blankId: string) => {
    if (disabled || mode !== "take") return;
    if (selectedChipId) {
      placeChipInBlank(blankId, selectedChipId);
    } else if (userMap[blankId]) {
      clearBlank(blankId);
    }
  };

  const handleDropOnBlank = (e: React.DragEvent, blankId: string) => {
    e.preventDefault();
    setDragOverBlankId(null);
    if (disabled || mode !== "take") return;
    const chipId = e.dataTransfer.getData("text/plain") || draggedChipId;
    if (chipId) {
      placeChipInBlank(blankId, chipId);
    }
    setDraggedChipId(null);
  };

  const handleDropOnBank = (e: React.DragEvent) => {
    e.preventDefault();
    if (disabled || mode !== "take") return;
    const sourceBlank = e.dataTransfer.getData("application/x-blank-id");
    if (sourceBlank) {
      clearBlank(sourceBlank);
    }
    setDraggedChipId(null);
  };

  const distractorOptions = React.useMemo(() => {
    if (mode !== "preview") return [];
    return options.filter((opt) => !usedChipIds.has(opt.id.toLowerCase()));
  }, [mode, options, usedChipIds]);

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Sentence with inline dropzones */}
      <div className="text-base sm:text-lg font-bold leading-relaxed sm:leading-loose">
        {segments.map((segment, idx) => {
          const match = segment.match(BLANK_ID_REGEX);
          if (!match) {
            if (!segment) return null;
            return <MathText key={idx} content={segment} />;
          }

          const blankId = match[1];

          if (mode === "take") {
            const placedId = userMap[blankId];
            const placedOption = placedId
              ? optionById.get(placedId.toLowerCase())
              : undefined;
            const isDragOver = dragOverBlankId === blankId;

            return (
              <span
                key={idx}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!disabled) setDragOverBlankId(blankId);
                }}
                onDragLeave={() => {
                  setDragOverBlankId((prev) =>
                    prev === blankId ? null : prev,
                  );
                }}
                onDrop={(e) => handleDropOnBlank(e, blankId)}
                className="mx-1.5 inline-flex items-center align-middle my-1"
              >
                {placedOption ? (
                  <span
                    draggable={!disabled}
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", placedOption.id);
                      e.dataTransfer.setData("application/x-blank-id", blankId);
                      setDraggedChipId(placedOption.id);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded border-2 border-foreground bg-primary px-2.5 py-1 text-sm font-black text-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] ${
                      disabled
                        ? "opacity-70"
                        : "cursor-grab active:cursor-grabbing"
                    } ${isDragOver ? "ring-2 ring-info ring-offset-1" : ""}`}
                  >
                    <GripVertical className="h-3.5 w-3.5 opacity-60 shrink-0" />
                    <MathText content={placedOption.text} />
                    {!disabled && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          clearBlank(blankId);
                        }}
                        aria-label={`Bỏ thẻ khỏi ô ${blankId}`}
                        className="ml-0.5 rounded-sm p-0.5 hover:bg-black/15 focus:outline-none focus:ring-2 focus:ring-foreground cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => handleBlankClick(blankId)}
                    aria-label={`Ô thả đáp án số ${blankId}${
                      selectedChipId ? ", bấm để thả thẻ đang chọn" : ""
                    }`}
                    className={`inline-flex h-8 sm:h-9 min-w-[96px] items-center justify-center rounded border-2 border-dashed px-3 text-xs font-black transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1 cursor-pointer ${
                      isDragOver
                        ? "border-primary bg-primary/25 text-foreground scale-105"
                        : selectedChipId
                          ? "border-primary bg-primary/10 text-foreground hover:bg-primary/20"
                          : "border-foreground/60 bg-muted/60 text-muted-foreground hover:border-foreground"
                    }`}
                  >
                    [{blankId}] {selectedChipId ? "Thả vào đây" : "Kéo thả"}
                  </button>
                )}
              </span>
            );
          }

          if (mode === "preview") {
            const expectedId = correctMap[blankId];
            const expectedOption = expectedId
              ? optionById.get(expectedId.toLowerCase())
              : undefined;
            return (
              <span
                key={idx}
                className="mx-1 inline-flex items-center gap-1 rounded border-2 border-foreground bg-success/20 px-2 py-0.5 text-sm font-black text-foreground align-middle my-0.5 shadow-[1px_1px_0px_hsl(var(--shadow-color))]"
              >
                <span className="text-[10px] uppercase text-muted-foreground">
                  [{blankId}]
                </span>
                {expectedOption ? (
                  <MathText content={expectedOption.text} />
                ) : (
                  <span className="italic text-muted-foreground">...</span>
                )}
              </span>
            );
          }

          // mode === "review"
          const actualId = userMap[blankId] ?? "";
          const expectedId = correctMap[blankId] ?? "";
          const actualOption = actualId
            ? optionById.get(actualId.toLowerCase())
            : undefined;
          const expectedOption = expectedId
            ? optionById.get(expectedId.toLowerCase())
            : undefined;
          const isCorrect =
            Boolean(actualId) &&
            isBlankAnswerCorrect(expectedId, actualId, "DRAG_AND_DROP");

          return (
            <span
              key={idx}
              className="mx-1 inline-flex flex-wrap items-center gap-1 align-middle my-0.5"
            >
              <span
                className={`inline-flex items-center gap-1 rounded border-2 px-2 py-0.5 text-sm font-black ${
                  isCorrect
                    ? "border-success bg-success/15 text-foreground"
                    : "border-destructive bg-destructive/15 text-foreground"
                }`}
              >
                <span className="text-[10px] font-bold text-muted-foreground">
                  [{blankId}]
                </span>
                {isCorrect ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 text-destructive shrink-0" />
                )}
                {actualOption ? (
                  <MathText content={actualOption.text} />
                ) : (
                  <span className="italic text-muted-foreground">Bỏ trống</span>
                )}
              </span>
              {!isCorrect && expectedOption && (
                <span className="inline-flex items-center gap-1 rounded border border-success/60 bg-success/10 px-1.5 py-0.5 text-xs font-black text-success">
                  <span>Đáp án:</span>
                  <MathText content={expectedOption.text} />
                </span>
              )}
            </span>
          );
        })}
      </div>

      {/* Option bank (take mode) */}
      {mode === "take" && (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDropOnBank}
          className="rounded-lg border-2 border-foreground bg-muted/40 p-3 sm:p-4 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-black uppercase tracking-wider text-foreground">
              Ngân hàng thẻ lựa chọn
            </span>
            <span className="text-[11px] font-semibold text-muted-foreground">
              {selectedChipId
                ? "Đang chọn thẻ — hãy bấm vào ô trống để đặt vào."
                : "Kéo thả thẻ vào ô trống (hoặc bấm chọn thẻ rồi bấm ô trống)."}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {options.map((opt) => {
              const isUsed = usedChipIds.has(opt.id.toLowerCase());
              const isSelected =
                selectedChipId?.toLowerCase() === opt.id.toLowerCase();

              return (
                <button
                  key={opt.id}
                  type="button"
                  draggable={!disabled && !isUsed}
                  disabled={disabled}
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", opt.id);
                    setDraggedChipId(opt.id);
                  }}
                  onDragEnd={() => {
                    setDraggedChipId(null);
                    setDragOverBlankId(null);
                  }}
                  onClick={() => handleChipClick(opt.id)}
                  aria-pressed={isSelected}
                  className={`inline-flex items-center gap-1.5 rounded border-2 border-foreground px-3 py-1.5 text-sm font-black transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1 ${
                    isUsed
                      ? "bg-muted text-muted-foreground border-dashed opacity-45 cursor-pointer hover:opacity-75"
                      : isSelected
                        ? "bg-primary text-black shadow-[0px_0px_0px_hsl(var(--shadow-color))] translate-x-[2px] translate-y-[2px] ring-2 ring-foreground cursor-pointer"
                        : "bg-card text-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:-translate-y-0.5 hover:bg-accent/40 cursor-grab active:cursor-grabbing"
                  }`}
                >
                  <GripVertical className="h-3.5 w-3.5 opacity-60 shrink-0" />
                  <MathText content={opt.text} />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Distractor chips summary (preview mode) */}
      {mode === "preview" && distractorOptions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-bold uppercase text-muted-foreground">
            Thẻ nhiễu:
          </span>
          {distractorOptions.map((opt) => (
            <span
              key={opt.id}
              className="inline-flex items-center rounded border border-dashed border-foreground/50 bg-muted/60 px-2 py-0.5 text-xs font-semibold text-muted-foreground"
            >
              <MathText content={opt.text} />
            </span>
          ))}
        </div>
      )}
    </div>
  );
});
