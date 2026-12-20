"use client";

import React, { useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { normalizeMath } from "@/lib/math/normalizer";

interface MathTextProps {
  content?: string | null;
  className?: string;
  block?: boolean;
}

interface Segment {
  type: "text" | "inline-math" | "block-math";
  value: string;
}

/**
 * Phân tích chuỗi thành các đoạn plain text, inline math ($...$) và block math ($$...$$)
 */
function parseMathSegments(rawText: string): Segment[] {
  const segments: Segment[] = [];
  // Regex khớp với $$...$$ (block) hoặc $...$ (inline)
  // Lưu ý: Không khớp với chuỗi rỗng $$ hoặc tiền tệ như $100 nếu không có $ đóng
  const regex = /(\$\$[\s\S]*?\$\$|\$(?!\$)[\s\S]*?\$)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(rawText)) !== null) {
    const matchIndex = match.index;
    if (matchIndex > lastIndex) {
      segments.push({
        type: "text",
        value: rawText.slice(lastIndex, matchIndex),
      });
    }

    const matchedStr = match[0];
    if (matchedStr.startsWith("$$") && matchedStr.endsWith("$$")) {
      segments.push({
        type: "block-math",
        value: matchedStr.slice(2, -2).trim(),
      });
    } else if (matchedStr.startsWith("$") && matchedStr.endsWith("$")) {
      segments.push({
        type: "inline-math",
        value: matchedStr.slice(1, -1).trim(),
      });
    }

    lastIndex = matchIndex + matchedStr.length;
  }

  if (lastIndex < rawText.length) {
    segments.push({
      type: "text",
      value: rawText.slice(lastIndex),
    });
  }

  return segments;
}

export const MathText = React.memo(function MathText({
  content,
  className = "",
  block = false,
}: MathTextProps) {
  const normalized = useMemo(() => normalizeMath(content), [content]);

  const segments = useMemo(() => {
    if (!normalized) return [];
    return parseMathSegments(normalized);
  }, [normalized]);

  if (!normalized) return null;

  const renderedSegments = segments.map((seg, idx) => {
    if (seg.type === "text") {
      // Giữ nguyên dòng mới nếu có
      if (seg.value.includes("\n")) {
        const lines = seg.value.split("\n");
        return (
          <React.Fragment key={idx}>
            {lines.map((line, lIdx) => (
              <React.Fragment key={lIdx}>
                {lIdx > 0 && <br />}
                {line}
              </React.Fragment>
            ))}
          </React.Fragment>
        );
      }
      return <React.Fragment key={idx}>{seg.value}</React.Fragment>;
    }

    const isDisplay = seg.type === "block-math" || block;

    try {
      const html = katex.renderToString(seg.value, {
        displayMode: isDisplay,
        throwOnError: false,
        trust: false,
        strict: false,
      });

      if (isDisplay) {
        return (
          <div
            key={idx}
            className="my-2 overflow-x-auto overflow-y-hidden text-center py-1"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      }

      return (
        <span
          key={idx}
          className="inline-math px-0.5"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    } catch {
      // Fallback an toàn nếu KaTeX gặp ngoại lệ không bắt được
      return (
        <span key={idx} className="font-mono text-destructive text-xs">
          ${seg.value}$
        </span>
      );
    }
  });

  return (
    <span className={`inline-block max-w-full align-middle ${className}`}>
      {renderedSegments}
    </span>
  );
});
