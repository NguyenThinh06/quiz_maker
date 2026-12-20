"use client";

import * as React from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { MathText } from "@/components/math/math-text";
import {
  formatBlankAnswerMap,
  isBlankAnswerCorrect,
  parseBlankAnswerMap,
} from "@/lib/quiz/scoring";

interface InlineBlankQuestionProps {
  text: string;
  mode: "take" | "review" | "preview";
  value?: string;
  correctAnswer?: string;
  onChange?: (formattedValue: string) => void;
  disabled?: boolean;
  className?: string;
}

const BLANK_SPLIT_REGEX = /(\{\{\d+\}\})/g;
const BLANK_ID_REGEX = /^\{\{(\d+)\}\}$/;

export const InlineBlankQuestion = React.memo(function InlineBlankQuestion({
  text,
  mode,
  value = "",
  correctAnswer = "",
  onChange,
  disabled = false,
  className = "",
}: InlineBlankQuestionProps) {
  const userMap = React.useMemo(() => parseBlankAnswerMap(value), [value]);
  const correctMap = React.useMemo(
    () => parseBlankAnswerMap(correctAnswer),
    [correctAnswer],
  );

  const segments = React.useMemo(() => text.split(BLANK_SPLIT_REGEX), [text]);

  const handleBlankChange = (blankId: string, nextVal: string) => {
    if (!onChange) return;
    const nextMap: Record<string, string> = { ...userMap, [blankId]: nextVal };
    onChange(formatBlankAnswerMap(nextMap));
  };

  return (
    <div
      className={`text-base sm:text-lg font-bold leading-relaxed sm:leading-loose ${className}`}
    >
      {segments.map((segment, idx) => {
        const match = segment.match(BLANK_ID_REGEX);
        if (!match) {
          if (!segment) return null;
          return <MathText key={idx} content={segment} />;
        }

        const blankId = match[1];

        if (mode === "take") {
          const currentVal = userMap[blankId] ?? "";
          return (
            <span
              key={idx}
              className="mx-1.5 inline-flex items-center align-middle my-1"
            >
              <span className="inline-flex h-8 sm:h-9 items-center rounded-l border-2 border-r-0 border-foreground bg-muted px-2 text-xs font-black text-foreground select-none">
                {blankId}
              </span>
              <input
                type="text"
                value={currentVal}
                disabled={disabled}
                onChange={(e) => handleBlankChange(blankId, e.target.value)}
                placeholder="Điền..."
                aria-label={`Ô trống số ${blankId}`}
                className="h-8 sm:h-9 min-w-[88px] max-w-[200px] w-[112px] sm:w-[136px] rounded-r border-2 border-foreground bg-card px-2.5 text-sm font-black text-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] placeholder:font-medium placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1 disabled:opacity-60"
              />
            </span>
          );
        }

        if (mode === "preview") {
          const expected = correctMap[blankId] ?? "";
          return (
            <span
              key={idx}
              className="mx-1 inline-flex items-center gap-1 rounded border-2 border-foreground bg-success/20 px-2 py-0.5 text-sm font-black text-foreground align-middle my-0.5 shadow-[1px_1px_0px_hsl(var(--shadow-color))]"
            >
              <span className="text-[10px] uppercase text-muted-foreground">
                [{blankId}]
              </span>
              <span>{expected || "..."}</span>
            </span>
          );
        }

        // mode === "review"
        const actual = userMap[blankId] ?? "";
        const expected = correctMap[blankId] ?? "";
        const isCorrect =
          Boolean(actual) &&
          isBlankAnswerCorrect(expected, actual, "FILL_IN_BLANK");
        const displayExpected = expected.split("|").join(" / ");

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
              <span className={!actual ? "italic text-muted-foreground" : ""}>
                {actual || "Bỏ trống"}
              </span>
            </span>
            {!isCorrect && expected && (
              <span className="inline-flex items-center rounded border border-success/60 bg-success/10 px-1.5 py-0.5 text-xs font-black text-success">
                Đáp án: {displayExpected}
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
});
