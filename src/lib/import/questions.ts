import { createQuestionSchema } from "@/lib/validations/question";
import { z } from "zod";
import { BadRequestError } from "@/lib/errors";
import { normalizeMath } from "@/lib/math/normalizer";
import { formatBlankAnswerMap, parseBlankAnswerMap } from "@/lib/quiz/scoring";

export const MAX_IMPORT_QUESTIONS = 2000;
export const MAX_IMPORT_TEXT_LENGTH = 10 * 1024 * 1024;

export class ImportValidationError extends BadRequestError {}

export type ParsedQuestion = Omit<
  z.infer<typeof createQuestionSchema>,
  "orderIndex"
>;

function normalizeQuestion(value: unknown): unknown {
  if (!value || typeof value !== "object") return value;
  const item = value as Record<string, unknown>;
  const rawType = String(item.type ?? "MULTIPLE_CHOICE").toUpperCase();
  const type =
    rawType === "SHORT_ANSWER" ||
    rawType === "DIEN_DAP_AN" ||
    rawType === "TRA_LOI_NGAN" ||
    rawType === "FILL_IN"
      ? "SHORT_ANSWER"
      : rawType === "FILL_IN_BLANK" ||
          rawType === "DIEN_O_TRONG" ||
          rawType === "CLOZE" ||
          rawType === "INLINE_FILL"
        ? "FILL_IN_BLANK"
        : rawType === "DRAG_AND_DROP" ||
            rawType === "KEO_THA" ||
            rawType === "DRAG_DROP"
          ? "DRAG_AND_DROP"
          : rawType === "TRUE_FALSE"
            ? "TRUE_FALSE"
            : "MULTIPLE_CHOICE";

  const answer = item.correctAnswer ?? item.answer ?? item.correct ?? "";
  const points =
    typeof item.points === "number" && item.points > 0
      ? item.points
      : typeof item.points === "string" && !isNaN(parseFloat(item.points))
        ? parseFloat(item.points)
        : 1.0;

  let options: unknown;
  let normalizedAnswer: unknown = answer;

  if (type === "SHORT_ANSWER") {
    options = [];
    normalizedAnswer = String(answer).trim();
  } else if (type === "FILL_IN_BLANK") {
    options = [];
    const ansStr =
      answer && typeof answer === "object"
        ? JSON.stringify(answer)
        : String(answer ?? "").trim();
    const formatted = formatBlankAnswerMap(parseBlankAnswerMap(ansStr));
    normalizedAnswer = formatted || ansStr;
  } else if (type === "DRAG_AND_DROP") {
    options = Array.isArray(item.options)
      ? item.options.map((option, index) =>
          typeof option === "string"
            ? { id: String(index + 1), text: option }
            : option,
        )
      : item.options;
    const ansStr =
      answer && typeof answer === "object"
        ? JSON.stringify(answer)
        : String(answer ?? "").trim();
    const parsedMap = parseBlankAnswerMap(ansStr);
    const normalizedMap: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsedMap)) {
      const matchedOpt = Array.isArray(options)
        ? options.find(
            (opt: unknown) =>
              opt !== null &&
              typeof opt === "object" &&
              "id" in opt &&
              typeof opt.id === "string" &&
              opt.id.toLowerCase() === v.toLowerCase(),
          )
        : undefined;
      normalizedMap[k] = matchedOpt ? (matchedOpt as { id: string }).id : v;
    }
    normalizedAnswer = formatBlankAnswerMap(normalizedMap) || ansStr;
  } else if (type === "TRUE_FALSE") {
    const rawOptions = Array.isArray(item.options) ? item.options : [];
    const lowerAns = String(answer).toLowerCase().trim();
    const isSingleTrueFalse =
      lowerAns === "true" ||
      lowerAns === "false" ||
      lowerAns === "đúng" ||
      lowerAns === "sai";

    // If sub-items are provided for THPT QG format (3-4 items, or 2 items with key-value answer)
    if (
      !isSingleTrueFalse &&
      rawOptions.length >= 2 &&
      rawOptions.length <= 4 &&
      rawOptions.some(
        (o) =>
          typeof o === "object" &&
          o &&
          "id" in o &&
          ["a", "b", "c", "d"].includes(String(o.id).toLowerCase()),
      )
    ) {
      options = rawOptions;
      normalizedAnswer = String(answer).trim();
    } else if (
      !isSingleTrueFalse &&
      rawOptions.length === 4 &&
      rawOptions.every((o) => typeof o === "string")
    ) {
      const letters = ["a", "b", "c", "d"];
      options = rawOptions.map((opt, idx) => ({
        id: letters[idx],
        text: opt,
      }));
      normalizedAnswer = String(answer).trim();
    } else {
      // Legacy 2-item true/false
      options = [
        { id: "true", text: "Đúng" },
        { id: "false", text: "Sai" },
      ];
      normalizedAnswer =
        lowerAns === "false" || lowerAns === "sai" ? "false" : "true";
    }
  } else {
    // MULTIPLE_CHOICE
    options = Array.isArray(item.options)
      ? item.options.map((option, index) =>
          typeof option === "string"
            ? { id: String.fromCharCode(65 + index), text: option }
            : option,
        )
      : item.options;

    const matchingOption =
      typeof answer === "string" && Array.isArray(options)
        ? options.find(
            (option: unknown) =>
              option !== null &&
              typeof option === "object" &&
              "id" in option &&
              typeof option.id === "string" &&
              option.id.toLowerCase() === String(answer).toLowerCase(),
          )
        : undefined;
    normalizedAnswer = matchingOption
      ? (matchingOption as { id: string }).id
      : answer;
  }

  const rawQuestionText = item.text ?? item.question ?? item.content;
  const rawExplanation = item.explanation;

  const sanitizedOptions = Array.isArray(options)
    ? options.map((opt) =>
        opt && typeof opt === "object" && "text" in opt
          ? {
              ...opt,
              text: normalizeMath(String((opt as { text: unknown }).text)),
            }
          : opt,
      )
    : options;

  return {
    text:
      typeof rawQuestionText === "string"
        ? normalizeMath(rawQuestionText)
        : rawQuestionText,
    type,
    options: sanitizedOptions,
    correctAnswer: normalizedAnswer,
    points,
    explanation:
      typeof rawExplanation === "string"
        ? normalizeMath(rawExplanation)
        : rawExplanation,
  };
}

export function validateQuestions(values: unknown): ParsedQuestion[] {
  if (!Array.isArray(values) || values.length === 0) {
    throw new ImportValidationError("Tài liệu phải chứa ít nhất một câu hỏi.");
  }
  if (values.length > MAX_IMPORT_QUESTIONS) {
    throw new ImportValidationError(
      `Mỗi lần nhập tối đa ${MAX_IMPORT_QUESTIONS} câu hỏi.`,
    );
  }
  return values.map((value, index) => {
    const parsed = createQuestionSchema.safeParse(normalizeQuestion(value));
    if (!parsed.success) {
      throw new ImportValidationError(
        `Câu ${index + 1}: ${parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ"}`,
      );
    }
    const { text, type, options, correctAnswer, points, explanation } =
      parsed.data;
    const question = {
      text,
      type,
      options,
      correctAnswer,
      points,
      explanation,
    };
    return question;
  });
}

export function readQuestionsFromText(rawText: string): ParsedQuestion[] {
  if (new TextEncoder().encode(rawText).byteLength > MAX_IMPORT_TEXT_LENGTH) {
    throw new ImportValidationError(
      "Nội dung tài liệu không được vượt quá 10MB.",
    );
  }
  let value: unknown;
  try {
    value = JSON.parse(rawText.replace(/^\uFEFF/, ""));
  } catch {
    throw new ImportValidationError(
      "Nội dung JSON không hợp lệ. Vui lòng kiểm tra lại cú pháp.",
    );
  }
  return validateQuestions(
    Array.isArray(value)
      ? value
      : value && typeof value === "object" && "questions" in value
        ? value.questions
        : value,
  );
}

export function serializeQuestions(questions: ParsedQuestion[]) {
  const text = JSON.stringify(questions, null, 2);
  if (new TextEncoder().encode(text).byteLength > MAX_IMPORT_TEXT_LENGTH) {
    throw new ImportValidationError(
      "Nội dung câu hỏi sau chuẩn hóa vượt quá 10MB. Vui lòng chia nhỏ tài liệu.",
    );
  }
  return text;
}

// Preview stays browser-safe: persistence and file decoding live elsewhere.
export function parseQuestionsFromText(rawText: string): ParsedQuestion[] {
  try {
    return readQuestionsFromText(rawText);
  } catch {
    return [];
  }
}
