import { QuestionType } from "@prisma/client";

export interface GradeResult {
  isCorrect: boolean;
  earnedPoints: number;
  maxPoints: number;
  feedback?: string;
}

/**
 * Parses any format of True/False sub-answers into a clean map { a: boolean, b: boolean, ... }
 * Supported formats:
 * - JSON: '{"a":true,"b":false,"c":true,"d":false}'
 * - Key-value: 'a:true,b:false,c:true,d:false' or 'a:T, b:F, c:T, d:F' or 'a:Đ, b:S'
 * - Comma sequence: 'Đ,S,Đ,Đ' or 'T,F,T,T' (mapped to a, b, c, d)
 * - Single value: 'true' / 'false' / 'đúng' / 'sai'
 */
export function parseTrueFalseMap(raw: string): Record<string, boolean> {
  if (!raw) return {};
  const str = raw.trim();

  // 1. JSON object format
  if (str.startsWith("{") && str.endsWith("}")) {
    try {
      const parsed = JSON.parse(str) as Record<string, unknown>;
      const res: Record<string, boolean> = {};
      for (const [k, v] of Object.entries(parsed)) {
        res[k.toLowerCase()] =
          typeof v === "boolean"
            ? v
            : String(v).toLowerCase() === "true" ||
              String(v).toLowerCase() === "t" ||
              String(v).toLowerCase() === "đ" ||
              String(v).toLowerCase() === "1";
      }
      return res;
    } catch {
      // fallback to text parsing
    }
  }

  const res: Record<string, boolean> = {};

  // 2. Key-value string like "a:true,b:false" or "a:true|b:false" or "a:T,b:F" or "A:Đ; B:S"
  if (str.includes(":") || str.includes("=")) {
    const parts = str
      .split(/[,;\n|]+/)
      .map((p) => p.trim())
      .filter(Boolean);
    for (const part of parts) {
      const [key, val] = part.split(/[:=]/).map((s) => s.trim());
      if (key && val) {
        const lowerVal = val.toLowerCase();
        res[key.toLowerCase()] =
          lowerVal === "true" ||
          lowerVal === "t" ||
          lowerVal === "đ" ||
          lowerVal === "dung" ||
          lowerVal === "1";
      }
    }
    return res;
  }

  // 3. Comma/pipe/space separated sequence like "Đ,S,Đ,Đ" or "T,F,T,T"
  const tokens = str
    .split(/[,;\s|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (tokens.length >= 2) {
    const letters = ["a", "b", "c", "d", "e", "f"];
    tokens.forEach((tok, idx) => {
      if (idx < letters.length) {
        const lower = tok.toLowerCase();
        res[letters[idx]] =
          lower === "true" ||
          lower === "t" ||
          lower === "đ" ||
          lower === "dung" ||
          lower === "1";
      }
    });
    return res;
  }

  // 4. Single True/False value
  const lower = str.toLowerCase();
  const isTrue =
    lower === "true" ||
    lower === "t" ||
    lower === "đ" ||
    lower === "dung" ||
    lower === "1";
  res["true"] = isTrue;
  return res;
}

export const BLANK_PLACEHOLDER_REGEX = /\{\{(\d+)\}\}/g;

/**
 * Extracts unique blank IDs (e.g. ["1", "2", "3"]) from question text in order of first appearance.
 */
export function extractBlankIds(text: string): string[] {
  if (!text) return [];
  const regex = new RegExp(BLANK_PLACEHOLDER_REGEX.source, "g");
  const seen = new Set<string>();
  const result: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const id = match[1];
    if (!seen.has(id)) {
      seen.add(id);
      result.push(id);
    }
  }
  return result;
}

/**
 * Parses blank answers into a clean map { "1": "...", "2": "..." }.
 * Supported formats:
 * - JSON object: '{"1":"-1","2":"2|2,0"}'
 * - Key-value string: '1:-1; 2:2|2,0' or '1=-1; 2=2' (does NOT split on '|')
 * - Semicolon sequence: '-1; 2; 3' -> { "1": "-1", "2": "2", "3": "3" }
 * - Single value: '-1' -> { "1": "-1" }
 */
export function parseBlankAnswerMap(raw: string): Record<string, string> {
  if (!raw) return {};
  const str = raw.trim();
  if (!str) return {};

  // 1. JSON object format
  if (str.startsWith("{") && str.endsWith("}")) {
    try {
      const parsed = JSON.parse(str) as Record<string, unknown>;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const res: Record<string, string> = {};
        for (const [k, v] of Object.entries(parsed)) {
          const cleanKey = k.trim();
          if (cleanKey && v !== undefined && v !== null) {
            res[cleanKey] = String(v).trim();
          }
        }
        return res;
      }
    } catch {
      // fallback to text parsing
    }
  }

  const res: Record<string, string> = {};

  // 2. Key-value string like "1:foo; 2:bar|baz" or "1=a\n2=b"
  if (str.includes(":") || str.includes("=")) {
    const parts = str
      .split(/[;\n]+/)
      .map((p) => p.trim())
      .filter(Boolean);
    let matchedKv = false;
    for (const part of parts) {
      const kv = part.match(/^([^:=]+)[:=]([\s\S]*)$/);
      if (kv) {
        const cleanKey = kv[1].trim();
        const cleanVal = kv[2].trim();
        if (cleanKey) {
          res[cleanKey] = cleanVal;
          matchedKv = true;
        }
      }
    }
    if (matchedKv) return res;
  }

  // 3. Semicolon-separated sequence like "a; b; c"
  if (str.includes(";")) {
    const tokens = str.split(";").map((s) => s.trim());
    tokens.forEach((tok, idx) => {
      if (tok) {
        res[String(idx + 1)] = tok;
      }
    });
    return res;
  }

  // 4. Single blank value
  res["1"] = str;
  return res;
}

/**
 * Formats a blank answer map into canonical sorted JSON, or "" when all values are empty.
 */
export function formatBlankAnswerMap(map: Record<string, string>): string {
  const entries = Object.entries(map)
    .map(([k, v]) => [k.trim(), String(v ?? "").trim()] as const)
    .filter(([k, v]) => k.length > 0 && v.length > 0)
    .sort(([a], [b]) => {
      const na = Number(a);
      const nb = Number(b);
      if (Number.isFinite(na) && Number.isFinite(nb)) {
        return na - nb;
      }
      return a.localeCompare(b);
    });

  if (entries.length === 0) return "";
  const sorted: Record<string, string> = {};
  for (const [k, v] of entries) {
    sorted[k] = v;
  }
  return JSON.stringify(sorted);
}

/**
 * Checks whether a single blank's user answer matches its expected answer.
 * - FILL_IN_BLANK: accepts '|'-separated variants (trimmed, case-insensitive)
 * - DRAG_AND_DROP: compares option IDs (trimmed, case-insensitive)
 */
export function isBlankAnswerCorrect(
  expected: string,
  actual: string,
  type: "FILL_IN_BLANK" | "DRAG_AND_DROP",
): boolean {
  const cleanActual = (actual || "").trim().toLowerCase();
  if (!cleanActual) return false;

  if (type === "FILL_IN_BLANK") {
    const variants = (expected || "")
      .split("|")
      .map((v) => v.trim().toLowerCase())
      .filter(Boolean);
    return variants.some((v) => v === cleanActual);
  }

  return cleanActual === (expected || "").trim().toLowerCase();
}

/**
 * Formats a map { a: true, b: false } into 'a:true,b:false'
 */
export function formatTrueFalseMap(map: Record<string, boolean>): string {
  return Object.entries(map)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k.toLowerCase()}:${v ? "true" : "false"}`)
    .join(",");
}

/**
 * Grades a student's answer for any QuestionType based on BGD&ĐT THPT Quốc Gia standards:
 * - MULTIPLE_CHOICE: 100% points if exact match, otherwise 0
 * - SHORT_ANSWER: 100% points if matches any '|' accepted variant (trimmed, case-insensitive)
 * - TRUE_FALSE (4-subitems barem THPT Quốc Gia):
 *     - 1 ý đúng: 0.1đ (hoặc 10% điểm câu)
 *     - 2 ý đúng: 0.25đ (hoặc 25% điểm câu)
 *     - 3 ý đúng: 0.5đ (hoặc 50% điểm câu)
 *     - 4 ý đúng: 1.0đ (hoặc 100% điểm câu)
 * - TRUE_FALSE (1 item legacy): 100% points if exact match
 */
export function gradeQuestion(
  type: QuestionType | string,
  correctAnswer: string,
  userAnswer: string | undefined | null,
  points: number = 1.0,
  optionsCount: number = 0,
): GradeResult {
  const maxPoints = Number(points) > 0 ? Number(points) : 1.0;
  const cleanUser = (userAnswer || "").trim();

  // If question is not answered
  if (!cleanUser) {
    return {
      isCorrect: false,
      earnedPoints: 0,
      maxPoints,
    };
  }

  // 1. MULTIPLE_CHOICE
  if (type === QuestionType.MULTIPLE_CHOICE || type === "MULTIPLE_CHOICE") {
    const isCorrect =
      cleanUser.toLowerCase() === correctAnswer.trim().toLowerCase();
    return {
      isCorrect,
      earnedPoints: isCorrect ? maxPoints : 0,
      maxPoints,
    };
  }

  // 2. SHORT_ANSWER
  if (type === QuestionType.SHORT_ANSWER || type === "SHORT_ANSWER") {
    const variants = correctAnswer
      .split("|")
      .map((v) => v.trim().toLowerCase())
      .filter(Boolean);

    const userLower = cleanUser.toLowerCase();
    const isCorrect = variants.some((v) => v === userLower);

    return {
      isCorrect,
      earnedPoints: isCorrect ? maxPoints : 0,
      maxPoints,
    };
  }

  // 3. TRUE_FALSE
  if (type === QuestionType.TRUE_FALSE || type === "TRUE_FALSE") {
    const isMultiSubitems =
      optionsCount > 2 ||
      correctAnswer.includes(":") ||
      correctAnswer.includes(",") ||
      cleanUser.includes(":");

    if (isMultiSubitems) {
      const correctMap = parseTrueFalseMap(correctAnswer);
      const userMap = parseTrueFalseMap(cleanUser);

      const subitemKeys = Object.keys(correctMap);
      if (subitemKeys.length === 0) {
        const isCorrect =
          cleanUser.toLowerCase() === correctAnswer.trim().toLowerCase();
        return {
          isCorrect,
          earnedPoints: isCorrect ? maxPoints : 0,
          maxPoints,
        };
      }

      let matchCount = 0;
      for (const k of subitemKeys) {
        if (userMap[k] !== undefined && userMap[k] === correctMap[k]) {
          matchCount++;
        }
      }

      // THPT Quốc Gia official barem:
      // 1 ý: 0.1đ / 1.0đ
      // 2 ý: 0.25đ / 1.0đ
      // 3 ý: 0.5đ / 1.0đ
      // 4 ý: 1.0đ / 1.0đ
      let ratio = 0;
      if (matchCount === 1) ratio = 0.1;
      else if (matchCount === 2) ratio = 0.25;
      else if (matchCount === 3) ratio = 0.5;
      else if (matchCount >= 4) ratio = 1.0;

      const earnedPoints = Math.round(maxPoints * ratio * 100) / 100;
      const isCorrect = matchCount === subitemKeys.length;

      return {
        isCorrect,
        earnedPoints,
        maxPoints,
        feedback: `Đúng ${matchCount}/${subitemKeys.length} ý (+${earnedPoints}đ)`,
      };
    } else {
      // Legacy 1-item True/False
      const isCorrect =
        cleanUser.toLowerCase() === correctAnswer.trim().toLowerCase();
      return {
        isCorrect,
        earnedPoints: isCorrect ? maxPoints : 0,
        maxPoints,
      };
    }
  }

  // 4. FILL_IN_BLANK & DRAG_AND_DROP (proportional partial credit per blank)
  if (
    type === QuestionType.FILL_IN_BLANK ||
    type === QuestionType.DRAG_AND_DROP
  ) {
    const blankType =
      type === QuestionType.DRAG_AND_DROP ? "DRAG_AND_DROP" : "FILL_IN_BLANK";
    const correctMap = parseBlankAnswerMap(correctAnswer);
    const userMap = parseBlankAnswerMap(cleanUser);
    const blankKeys = Object.keys(correctMap);

    if (blankKeys.length === 0) {
      return {
        isCorrect: false,
        earnedPoints: 0,
        maxPoints,
      };
    }

    let matchCount = 0;
    for (const k of blankKeys) {
      const expected = correctMap[k];
      const actual = userMap[k];
      if (actual && isBlankAnswerCorrect(expected, actual, blankType)) {
        matchCount++;
      }
    }

    const ratio = matchCount / blankKeys.length;
    const earnedPoints = Math.round(maxPoints * ratio * 100) / 100;
    const isCorrect = matchCount === blankKeys.length;

    return {
      isCorrect,
      earnedPoints,
      maxPoints,
      feedback: `Đúng ${matchCount}/${blankKeys.length} ô (+${earnedPoints}đ)`,
    };
  }

  // Default fallback
  const isCorrect =
    cleanUser.toLowerCase() === correctAnswer.trim().toLowerCase();
  return {
    isCorrect,
    earnedPoints: isCorrect ? maxPoints : 0,
    maxPoints,
  };
}

/**
 * Converts total earned points into the 10-point scale rounded to 1 decimal place.
 */
export function computeScaledScore(
  totalEarnedPoints: number,
  totalMaxPoints: number,
): number {
  if (totalMaxPoints <= 0) return 0;
  return Math.round((totalEarnedPoints / totalMaxPoints) * 10 * 10) / 10;
}

/**
 * Computes final score from originalScore while preserving teacher review status & penalty.
 */
export function applyPenaltyToScore(
  originalScore: number,
  reviewStatus: string,
  penaltyPoints?: number | null,
): number {
  if (reviewStatus === "INVALID") return 0;
  if (reviewStatus === "PENALIZED") {
    const penalty = Math.max(0, penaltyPoints ?? 0);
    return Math.max(0, Math.round((originalScore - penalty) * 10) / 10);
  }
  return originalScore;
}
