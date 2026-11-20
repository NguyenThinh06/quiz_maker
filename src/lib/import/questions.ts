import { createQuestionSchema } from "@/lib/validations/question";
import { z } from "zod";
import { BadRequestError } from "@/lib/errors";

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
  const type = item.type ?? "MULTIPLE_CHOICE";
  const answer = item.correctAnswer ?? item.answer ?? item.correct;
  const normalizedAnswer =
    type === "TRUE_FALSE" ? String(answer).toLowerCase() : answer;
  const options =
    type === "TRUE_FALSE"
      ? [
          { id: "true", text: "Đúng" },
          { id: "false", text: "Sai" },
        ]
      : Array.isArray(item.options)
        ? item.options.map((option, index) =>
            typeof option === "string"
              ? { id: String.fromCharCode(65 + index), text: option }
              : option,
          )
        : item.options;
  const matchingOption =
    typeof normalizedAnswer === "string" && Array.isArray(options)
      ? options.find(
          (option: unknown) =>
            option !== null &&
            typeof option === "object" &&
            "id" in option &&
            typeof option.id === "string" &&
            option.id.toLowerCase() === normalizedAnswer.toLowerCase(),
        )
      : undefined;
  return {
    text: item.text ?? item.question ?? item.content,
    type,
    options,
    correctAnswer: matchingOption?.id ?? normalizedAnswer,
    explanation: item.explanation,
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
    const { text, type, options, correctAnswer, explanation } = parsed.data;
    const question = { text, type, options, correctAnswer, explanation };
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
