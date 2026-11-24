import { prisma, SourceStatus } from "@/lib/db/prisma";
import { BadRequestError } from "@/lib/errors";
import {
  MAX_IMPORT_TEXT_LENGTH,
  serializeQuestions,
} from "@/lib/import/questions";
import { deleteR2Object, getR2ObjectBuffer } from "@/lib/storage/r2";
import { isOcrMimeType } from "@/lib/validations/source";
import {
  extractRawTextWithGeminiMedia,
  parseQuestionsWithGemini,
} from "@/services/ai-parser.service";
import { ForbiddenError, NotFoundError } from "@/services/library.service";

export type OcrMode = "auto" | "worker" | "gemini";

async function getOwnedSourceWithKey(sourceId: string, userId: string) {
  const source = await prisma.source.findUnique({
    where: { id: sourceId },
  });
  if (!source) {
    throw new NotFoundError("Không tìm thấy tài liệu.");
  }
  if (source.userId !== userId) {
    throw new ForbiddenError("Bạn không có quyền truy cập tài liệu này.");
  }
  return source;
}

async function callExternalOcrWorker(
  buffer: Buffer,
  mimeType: string,
  language = "vie",
): Promise<string> {
  const workerUrl = process.env.OCR_WORKER_URL?.trim();
  if (!workerUrl) {
    throw new BadRequestError("Chưa cấu hình OCR_WORKER_URL.");
  }

  const endpoint = `${workerUrl.replace(/\/+$/, "")}/ocr/process`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const secret = process.env.OCR_WORKER_SECRET?.trim();
  if (secret) {
    headers["X-OCR-Secret"] = secret;
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      file_bytes_base64: buffer.toString("base64"),
      mime_type: mimeType,
      language,
    }),
    signal: AbortSignal.timeout(120_000),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => "");
    throw new BadRequestError(
      `OCR Worker lỗi HTTP ${response.status}${errBody ? `: ${errBody.slice(0, 200)}` : ""}`,
    );
  }

  const data = (await response.json()) as {
    status?: string;
    raw_text?: string;
    error?: string;
  };

  if (data.status !== "COMPLETED" || !data.raw_text?.trim()) {
    throw new BadRequestError(
      data.error || "OCR Worker không trích xuất được văn bản từ tệp này.",
    );
  }

  return data.raw_text.trim();
}

export async function runSourceOcr(
  sourceId: string,
  userId: string,
  options?: { mode?: OcrMode; language?: string },
) {
  const source = await getOwnedSourceWithKey(sourceId, userId);

  if (!isOcrMimeType(source.mimeType)) {
    throw new BadRequestError(
      "Chỉ hỗ trợ chạy OCR cho tài liệu PDF hoặc Hình ảnh.",
    );
  }

  if (!source.fileKey) {
    throw new BadRequestError(
      "Không tìm thấy tệp gốc để nhận dạng. Vui lòng tải lên lại tệp.",
    );
  }

  await prisma.source.update({
    where: { id: sourceId, userId },
    data: {
      status: SourceStatus.PROCESSING,
      errorMessage: null,
    },
  });

  try {
    const buffer = await getR2ObjectBuffer(source.fileKey);
    const mode = options?.mode ?? "auto";
    const language = options?.language ?? "vie";

    let rawText = "";
    let ocrEngine: "deepdoc-vietocr" | "gemini-vision" = "deepdoc-vietocr";

    if (mode === "gemini") {
      rawText = await extractRawTextWithGeminiMedia(buffer, source.mimeType);
      ocrEngine = "gemini-vision";
    } else if (mode === "worker") {
      rawText = await callExternalOcrWorker(buffer, source.mimeType, language);
      ocrEngine = "deepdoc-vietocr";
    } else {
      // Auto mode: prefer DeepDoc + VietOCR worker, fall back to Gemini Vision if unavailable
      const hasWorkerUrl = Boolean(process.env.OCR_WORKER_URL?.trim());
      if (hasWorkerUrl) {
        try {
          rawText = await callExternalOcrWorker(
            buffer,
            source.mimeType,
            language,
          );
          ocrEngine = "deepdoc-vietocr";
        } catch (workerError) {
          console.warn(
            "[OCR] Worker unavailable, checking Gemini Vision fallback:",
            workerError,
          );
          if (!process.env.GEMINI_API_KEY?.trim()) {
            throw workerError;
          }
          rawText = await extractRawTextWithGeminiMedia(
            buffer,
            source.mimeType,
          );
          ocrEngine = "gemini-vision";
        }
      } else if (process.env.GEMINI_API_KEY?.trim()) {
        rawText = await extractRawTextWithGeminiMedia(buffer, source.mimeType);
        ocrEngine = "gemini-vision";
      } else {
        throw new BadRequestError(
          "Chưa cấu hình OCR_WORKER_URL hoặc GEMINI_API_KEY để nhận diện tài liệu.",
        );
      }
    }

    if (!rawText.trim()) {
      throw new BadRequestError(
        "Không trích xuất được văn bản nào từ tài liệu này.",
      );
    }

    const updated = await prisma.source.update({
      where: { id: sourceId, userId },
      omit: { fileKey: true },
      data: {
        rawText: rawText.trim(),
        status: SourceStatus.PROCESSING,
        errorMessage: null,
      },
    });

    return { source: updated, ocrEngine };
  } catch (error) {
    const safeMsg =
      error instanceof BadRequestError
        ? error.message
        : "Đã xảy ra lỗi khi bóc tách văn bản OCR.";
    await prisma.source
      .update({
        where: { id: sourceId, userId },
        data: {
          status: SourceStatus.FAILED,
          errorMessage: safeMsg,
        },
      })
      .catch(() => {});
    if (error instanceof BadRequestError) {
      throw error;
    }
    throw new BadRequestError(safeMsg);
  }
}

export async function updateSourceRawOcrText(
  sourceId: string,
  userId: string,
  rawText: string,
) {
  await getOwnedSourceWithKey(sourceId, userId);

  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new BadRequestError("Văn bản OCR không được để trống.");
  }
  if (new TextEncoder().encode(trimmed).byteLength > MAX_IMPORT_TEXT_LENGTH) {
    throw new BadRequestError("Nội dung văn bản vượt quá giới hạn 10MB.");
  }

  return prisma.source.update({
    where: { id: sourceId, userId },
    omit: { fileKey: true },
    data: {
      rawText: trimmed,
      status: SourceStatus.PROCESSING,
      errorMessage: null,
    },
  });
}

export async function parseSourceWithAi(
  sourceId: string,
  userId: string,
  customRawText?: string,
) {
  const source = await getOwnedSourceWithKey(sourceId, userId);

  const textToParse = (customRawText ?? source.rawText ?? "").trim();
  if (!textToParse) {
    throw new BadRequestError(
      "Chưa có nội dung văn bản OCR để AI phân tích. Vui lòng chạy OCR trước.",
    );
  }

  try {
    const parsed = await parseQuestionsWithGemini(textToParse);
    const oldFileKey = source.fileKey;

    const updated = await prisma.source.update({
      where: { id: sourceId, userId },
      omit: { fileKey: true },
      data: {
        rawText: serializeQuestions(parsed.questions),
        status: SourceStatus.COMPLETED,
        errorMessage: null,
        fileKey: "",
      },
    });

    if (oldFileKey && oldFileKey.startsWith("ocr-sources/")) {
      await deleteR2Object(oldFileKey);
    }

    return {
      source: updated,
      topic: parsed.topic,
      questionsCount: parsed.questions.length,
    };
  } catch (error) {
    const safeMsg =
      error instanceof BadRequestError
        ? error.message
        : "Đã xảy ra lỗi khi dùng Gemini AI phân tích câu hỏi.";
    await prisma.source
      .update({
        where: { id: sourceId, userId },
        data: {
          errorMessage: safeMsg,
        },
      })
      .catch(() => {});
    if (error instanceof BadRequestError) {
      throw error;
    }
    throw new BadRequestError(safeMsg);
  }
}
