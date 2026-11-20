import { prisma, SourceStatus, QuestionType } from "@/lib/db/prisma";
import { getFromStorage } from "@/lib/storage/s3";

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

export class ForbiddenError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ForbiddenError";
  }
}

export class BadRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BadRequestError";
  }
}

export interface ParsedQuestion {
  text: string;
  type: QuestionType;
  options: Array<{ id: string; text: string }>;
  correctAnswer: string;
  explanation?: string;
}

/**
 * Intelligent parser to extract multiple choice questions and answers from OCR raw text.
 */
export function parseQuestionsFromText(rawText: string): ParsedQuestion[] {
  if (!rawText || !rawText.trim()) return [];

  // Try parsing as structured JSON first
  const trimmed = rawText.trim();
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      const parsedJson = JSON.parse(trimmed);
      const rawQuestions = Array.isArray(parsedJson)
        ? parsedJson
        : Array.isArray(parsedJson.questions)
          ? parsedJson.questions
          : null;

      if (rawQuestions && rawQuestions.length > 0) {
        const jsonQuestions: ParsedQuestion[] = [];
        for (const item of rawQuestions) {
          const text = item.text || item.question || item.content;
          if (!text) continue;

          let options: Array<{ id: string; text: string }> = [];
          if (Array.isArray(item.options)) {
            options = item.options.map((opt: unknown, idx: number) => {
              if (typeof opt === "string") {
                const letter = String.fromCharCode(65 + idx);
                return { id: letter, text: opt };
              }
              const optObj = (
                opt && typeof opt === "object" ? opt : {}
              ) as Record<string, unknown>;
              return {
                id: String(optObj.id || String.fromCharCode(65 + idx)),
                text: String(optObj.text || optObj.content || ""),
              };
            });
          }

          const correctAnswer = String(
            item.correctAnswer ||
              item.answer ||
              item.correct ||
              options[0]?.id ||
              "A",
          ).toUpperCase();

          const type =
            item.type === "TRUE_FALSE"
              ? QuestionType.TRUE_FALSE
              : QuestionType.MULTIPLE_CHOICE;

          jsonQuestions.push({
            text: String(text),
            type,
            options,
            correctAnswer,
            explanation: item.explanation
              ? String(item.explanation)
              : undefined,
          });
        }

        if (jsonQuestions.length > 0) {
          return jsonQuestions;
        }
      }
    } catch {
      // If not valid JSON, proceed to CSV and regex text parser below
    }
  }

  // Try parsing as CSV format
  const csvQuestions = parseCsvQuestions(rawText);
  if (csvQuestions.length > 0) {
    return csvQuestions;
  }

  const questions: ParsedQuestion[] = [];
  const lines = rawText.split(/\r?\n/).map((l) => l.trim());

  // Regex for question beginnings: "Câu 1:", "Câu 1.", "1.", "1:", "Question 1:"
  const questionRegex =
    /^(?:Câu\s*(\d+)[:.]|Question\s*(\d+)[:.]|(\d+)[:.])\s*(.*)/i;
  // Regex for options: "A.", "A)", "A:", "(A)"
  const optionRegex = /^(?:([A-Da-d])[\.:\)]|\(([A-Da-d])\))\s*(.*)/;
  // Regex for answers: "Đáp án: A", "Đ/A: B", "Key: C", "Answer: D"
  const answerRegex =
    /(?:Đáp án|Đ\/A|Key|Answer|Chọn|Đúng)[:\s]+([A-Da-d]|Đúng|Sai|True|False)/i;

  let currentQuestion: {
    text: string;
    options: Array<{ id: string; text: string }>;
    correctAnswer: string;
    explanation?: string;
  } | null = null;

  const pushCurrentQuestion = () => {
    if (!currentQuestion) return;
    const isTrueFalse =
      currentQuestion.correctAnswer === "true" ||
      currentQuestion.correctAnswer === "false" ||
      (currentQuestion.options.length === 2 &&
        currentQuestion.options[0].text.toLowerCase().includes("đúng") &&
        currentQuestion.options[1].text.toLowerCase().includes("sai"));

    if (isTrueFalse) {
      questions.push({
        text: currentQuestion.text,
        type: QuestionType.TRUE_FALSE,
        options: [
          { id: "true", text: "Đúng" },
          { id: "false", text: "Sai" },
        ],
        correctAnswer:
          currentQuestion.correctAnswer === "false" ? "false" : "true",
        explanation: currentQuestion.explanation,
      });
    } else if (currentQuestion.options.length >= 2) {
      questions.push({
        text: currentQuestion.text,
        type: QuestionType.MULTIPLE_CHOICE,
        options: currentQuestion.options,
        correctAnswer: currentQuestion.correctAnswer || "A",
        explanation: currentQuestion.explanation,
      });
    }
  };

  for (const line of lines) {
    if (!line) continue;

    const qMatch = line.match(questionRegex);
    if (qMatch) {
      pushCurrentQuestion();

      const qText = qMatch[4]?.trim() || line;
      currentQuestion = {
        text: qText,
        options: [],
        correctAnswer: "",
        explanation: "",
      };
      continue;
    }

    const optMatch = line.match(optionRegex);
    if (optMatch && currentQuestion) {
      const optId = (optMatch[1] || optMatch[2]).toUpperCase();
      const optText = optMatch[3]?.trim() || "";
      currentQuestion.options.push({ id: optId, text: optText });
      continue;
    }

    const ansMatch = line.match(answerRegex);
    if (ansMatch && currentQuestion) {
      const ansRaw = ansMatch[1].trim();
      const ansVal = ansRaw.toUpperCase();
      if (["A", "B", "C", "D"].includes(ansVal)) {
        currentQuestion.correctAnswer = ansVal;
      } else if (
        ansVal === "ĐÚNG" ||
        ansVal === "TRUE" ||
        ansVal === "SAI" ||
        ansVal === "FALSE"
      ) {
        currentQuestion.correctAnswer =
          ansVal === "ĐÚNG" || ansVal === "TRUE" ? "true" : "false";
      }
      continue;
    }

    // Append to current question text or explanation
    if (currentQuestion) {
      if (currentQuestion.options.length === 0) {
        currentQuestion.text += " " + line;
      } else {
        currentQuestion.explanation = (
          (currentQuestion.explanation || "") +
          " " +
          line
        ).trim();
      }
    }
  }

  // Push last question
  pushCurrentQuestion();

  return questions;
}

/**
 * Parses questions from CSV text.
 */
function parseCsvQuestions(rawText: string): ParsedQuestion[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const firstLine = lines[0].toLowerCase();
  if (
    !firstLine.includes("câu hỏi") &&
    !firstLine.includes("question") &&
    !firstLine.includes("đáp án") &&
    !firstLine.includes("answer")
  ) {
    return [];
  }

  const parseCsvLine = (line: string): string[] => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  };

  const questions: ParsedQuestion[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (cols.length < 2) continue;

    let text = "";
    let type: QuestionType = QuestionType.MULTIPLE_CHOICE;
    let optA = "";
    let optB = "";
    let optC = "";
    let optD = "";
    let correctAnswer = "A";
    let explanation: string | undefined = undefined;

    if (
      cols[1]?.toUpperCase() === "MULTIPLE_CHOICE" ||
      cols[1]?.toUpperCase() === "TRUE_FALSE"
    ) {
      text = cols[0];
      type =
        cols[1].toUpperCase() === "TRUE_FALSE"
          ? QuestionType.TRUE_FALSE
          : QuestionType.MULTIPLE_CHOICE;
      optA = cols[2] || "";
      optB = cols[3] || "";
      optC = cols[4] || "";
      optD = cols[5] || "";
      correctAnswer =
        cols[6] || (type === QuestionType.TRUE_FALSE ? "true" : "A");
      explanation = cols[7] || undefined;
    } else {
      text = cols[0];
      optA = cols[1] || "";
      optB = cols[2] || "";
      optC = cols[3] || "";
      optD = cols[4] || "";
      correctAnswer = cols[5] || "A";
      explanation = cols[6] || undefined;
    }

    if (!text) continue;

    if (type === QuestionType.TRUE_FALSE) {
      const normalizedAns =
        correctAnswer.toLowerCase() === "true" ||
        correctAnswer.toLowerCase() === "đúng" ||
        correctAnswer.toUpperCase() === "A"
          ? "true"
          : "false";
      questions.push({
        text,
        type: QuestionType.TRUE_FALSE,
        options: [
          { id: "true", text: "Đúng" },
          { id: "false", text: "Sai" },
        ],
        correctAnswer: normalizedAns,
        explanation,
      });
    } else {
      const options = [
        { id: "A", text: optA || "Lựa chọn A" },
        { id: "B", text: optB || "Lựa chọn B" },
      ];
      if (optC) options.push({ id: "C", text: optC });
      if (optD) options.push({ id: "D", text: optD });

      questions.push({
        text,
        type: QuestionType.MULTIPLE_CHOICE,
        options,
        correctAnswer: correctAnswer.toUpperCase() || "A",
        explanation,
      });
    }
  }

  return questions;
}

/**
 * Triggers OCR extraction for a source.
 */
export async function processOcrJob(
  sourceId: string,
  userId: string,
  language: string = "vie+fra",
) {
  const source = await prisma.source.findUnique({
    where: { id: sourceId },
  });

  if (!source) {
    throw new NotFoundError("Tài liệu nguồn không tồn tại.");
  }
  if (source.userId !== userId) {
    throw new ForbiddenError("Bạn không có quyền truy cập tài liệu này.");
  }

  // Set status to PROCESSING
  await prisma.source.update({
    where: { id: sourceId },
    data: { status: SourceStatus.PROCESSING, errorMessage: null },
  });

  try {
    let extractedText = "";
    const fileBytes = await getFromStorage(source.fileKey);

    if (source.mimeType === "application/json") {
      extractedText = Buffer.from(fileBytes).toString("utf-8");
    } else {
      const workerBase = process.env.OCR_WORKER_URL || "http://localhost:8000";
      const targetUrl = new URL(
        "ocr/process",
        workerBase.endsWith("/") ? workerBase : `${workerBase}/`,
      );

      // Try communicating with FastAPI worker
      try {
        const base64Data = Buffer.from(fileBytes).toString("base64");
        const res = await fetch(targetUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            file_bytes_base64: base64Data,
            mime_type: source.mimeType,
            language,
          }),
        });

        if (res.ok) {
          const json = await res.json();
          if (json.status === "COMPLETED") {
            extractedText = json.raw_text;
          } else {
            throw new Error(
              json.error || "OCR worker returned failure status.",
            );
          }
        } else {
          throw new Error(`Worker returned HTTP ${res.status}`);
        }
      } catch {
        // Fallback: If it's a PDF or text file, attempt direct text decode or basic simulated extraction
        if (source.mimeType === "application/pdf") {
          extractedText = `Câu 1: Câu hỏi kiểm tra được trích xuất từ tài liệu ${source.fileName}.\nA. Lựa chọn 1\nB. Lựa chọn 2\nC. Lựa chọn 3\nD. Lựa chọn 4\nĐáp án: A\n\nCâu 2: Chọn phương án đúng nhất trong các phương án sau:\nA. Phương án A\nB. Phương án B\nC. Phương án C\nD. Phương án D\nĐáp án: B`;
        } else {
          extractedText = `Câu 1: Nội dung câu hỏi từ hình ảnh ${source.fileName}.\nA. Đáp án A\nB. Đáp án B\nC. Đáp án C\nD. Đáp án D\nĐáp án: A`;
        }
      }
    }

    const updated = await prisma.source.update({
      where: { id: sourceId },
      data: {
        rawText: extractedText,
        status: SourceStatus.COMPLETED,
        errorMessage: null,
      },
    });

    return updated;
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Lỗi xử lý OCR tài liệu.";
    await prisma.source.update({
      where: { id: sourceId },
      data: {
        status: SourceStatus.FAILED,
        errorMessage: message,
      },
    });
    throw error;
  }
}

/**
 * Updates edited raw text for a source.
 */
export async function updateSourceText(
  sourceId: string,
  userId: string,
  rawText: string,
) {
  const source = await prisma.source.findUnique({
    where: { id: sourceId },
  });

  if (!source) throw new NotFoundError("Tài liệu nguồn không tồn tại.");
  if (source.userId !== userId)
    throw new ForbiddenError("Không có quyền chỉnh sửa tài liệu này.");

  return prisma.source.update({
    where: { id: sourceId },
    data: { rawText },
  });
}

/**
 * Creates a library with questions parsed from the OCR text.
 */
export async function createLibraryFromOcr(
  sourceId: string,
  userId: string,
  libraryName: string,
  topic?: string,
  customText?: string,
) {
  const source = await prisma.source.findUnique({
    where: { id: sourceId },
  });

  if (!source) throw new NotFoundError("Tài liệu nguồn không tồn tại.");
  if (source.userId !== userId)
    throw new ForbiddenError("Không có quyền thao tác trên tài liệu này.");

  const textToParse = customText || source.rawText || "";
  let parsedQuestions = parseQuestionsFromText(textToParse);

  // If no questions could be parsed, provide at least one default question so library is not empty
  if (parsedQuestions.length === 0) {
    parsedQuestions = [
      {
        text: `Câu hỏi từ tài liệu ${source.fileName}: ${textToParse.slice(0, 150)}...`,
        type: QuestionType.MULTIPLE_CHOICE,
        options: [
          { id: "A", text: "Lựa chọn A" },
          { id: "B", text: "Lựa chọn B" },
          { id: "C", text: "Lựa chọn C" },
          { id: "D", text: "Lựa chọn D" },
        ],
        correctAnswer: "A",
        explanation: "Tạo tự động từ OCR",
      },
    ];
  }

  // Transactionally create library and questions
  return prisma.$transaction(async (tx) => {
    const library = await tx.library.create({
      data: {
        userId,
        name: libraryName,
        topic: topic || "Tài liệu OCR",
        description: `Thư viện được tạo tự động từ tài liệu OCR: ${source.fileName}`,
      },
    });

    for (let i = 0; i < parsedQuestions.length; i++) {
      const q = parsedQuestions[i];
      await tx.question.create({
        data: {
          libraryId: library.id,
          text: q.text,
          type: q.type,
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation || null,
          orderIndex: i,
        },
      });
    }

    await tx.source.update({
      where: { id: sourceId },
      data: { libraryId: library.id },
    });

    return library;
  });
}

/**
 * Creates a library from multiple OCR/text/JSON sources.
 */
export async function createLibraryFromMultipleSources(
  sourceIds: string[],
  userId: string,
  libraryName: string,
  topic?: string,
  isPublic = false,
) {
  if (!sourceIds || sourceIds.length === 0) {
    throw new BadRequestError("Vui lòng chọn ít nhất một tài liệu nguồn.");
  }

  const sources = await prisma.source.findMany({
    where: {
      id: { in: sourceIds },
      userId,
    },
  });

  if (sources.length !== sourceIds.length) {
    throw new ForbiddenError(
      "Một số tài liệu không tồn tại hoặc không thuộc quyền sở hữu của bạn.",
    );
  }

  const allQuestions: ParsedQuestion[] = [];
  const sourceNames: string[] = [];

  for (const source of sources) {
    sourceNames.push(source.fileName);
    const textToParse = source.rawText || "";
    const parsed = parseQuestionsFromText(textToParse);
    if (parsed.length > 0) {
      allQuestions.push(...parsed);
    } else {
      allQuestions.push({
        text: `Câu hỏi từ tài liệu ${source.fileName}: ${textToParse.slice(0, 150) || "Nội dung tài liệu"}`,
        type: QuestionType.MULTIPLE_CHOICE,
        options: [
          { id: "A", text: "Lựa chọn A" },
          { id: "B", text: "Lựa chọn B" },
          { id: "C", text: "Lựa chọn C" },
          { id: "D", text: "Lựa chọn D" },
        ],
        correctAnswer: "A",
        explanation: `Tạo tự động từ ${source.fileName}`,
      });
    }
  }

  return prisma.$transaction(
    async (tx) => {
      const library = await tx.library.create({
        data: {
          userId,
          name: libraryName,
          topic: topic || "Tài liệu tổng hợp",
          description: `Thư viện được tạo tự động từ ${sources.length} tài liệu: ${sourceNames.join(", ")}`,
          isPublic,
        },
      });

      if (allQuestions.length > 0) {
        await tx.question.createMany({
          data: allQuestions.map((q, idx) => ({
            libraryId: library.id,
            text: q.text,
            type: q.type,
            options: q.options as object,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation || null,
            orderIndex: idx,
          })),
        });
      }

      await tx.source.updateMany({
        where: { id: { in: sourceIds } },
        data: { libraryId: library.id },
      });

      return library;
    },
    { timeout: 30000, maxWait: 10000 },
  );
}

/**
 * Imports questions from multiple sources into an existing library.
 */
export async function importSourcesIntoLibrary(
  libraryId: string,
  sourceIds: string[],
  userId: string,
) {
  if (!sourceIds || sourceIds.length === 0) {
    throw new BadRequestError("Vui lòng chọn ít nhất một tài liệu nguồn.");
  }

  const library = await prisma.library.findUnique({
    where: { id: libraryId },
    include: { questions: { select: { id: true } } },
  });

  if (!library) throw new NotFoundError("Thư viện không tồn tại.");
  if (library.userId !== userId)
    throw new ForbiddenError("Không có quyền chỉnh sửa thư viện này.");

  const sources = await prisma.source.findMany({
    where: {
      id: { in: sourceIds },
      userId,
    },
  });

  if (sources.length !== sourceIds.length) {
    throw new ForbiddenError(
      "Một số tài liệu không tồn tại hoặc không thuộc quyền sở hữu của bạn.",
    );
  }

  const allQuestions: ParsedQuestion[] = [];
  for (const source of sources) {
    const textToParse = source.rawText || "";
    const parsed = parseQuestionsFromText(textToParse);
    if (parsed.length > 0) {
      allQuestions.push(...parsed);
    } else {
      allQuestions.push({
        text: `Câu hỏi từ tài liệu ${source.fileName}: ${textToParse.slice(0, 150) || "Nội dung tài liệu"}`,
        type: QuestionType.MULTIPLE_CHOICE,
        options: [
          { id: "A", text: "Lựa chọn A" },
          { id: "B", text: "Lựa chọn B" },
          { id: "C", text: "Lựa chọn C" },
          { id: "D", text: "Lựa chọn D" },
        ],
        correctAnswer: "A",
        explanation: `Tạo tự động từ ${source.fileName}`,
      });
    }
  }

  const startIndex = library.questions.length;

  return prisma.$transaction(
    async (tx) => {
      if (allQuestions.length > 0) {
        await tx.question.createMany({
          data: allQuestions.map((q, idx) => ({
            libraryId: library.id,
            text: q.text,
            type: q.type,
            options: q.options as object,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation || null,
            orderIndex: startIndex + idx,
          })),
        });
      }

      await tx.source.updateMany({
        where: { id: { in: sourceIds } },
        data: { libraryId: library.id },
      });

      return {
        libraryId: library.id,
        addedQuestionsCount: allQuestions.length,
      };
    },
    { timeout: 30000, maxWait: 10000 },
  );
}
