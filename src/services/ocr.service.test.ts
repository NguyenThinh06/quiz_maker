import { beforeEach, describe, expect, it, vi } from "vitest";
import { SourceStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { BadRequestError } from "@/lib/errors";
import * as r2 from "@/lib/storage/r2";
import * as aiParser from "@/services/ai-parser.service";
import { ForbiddenError, NotFoundError } from "@/services/library.service";
import {
  parseSourceWithAi,
  runSourceOcr,
  updateSourceRawOcrText,
} from "./ocr.service";

beforeEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

const basePdfSource = {
  id: "src-1",
  userId: "owner",
  fileName: "de_thi.pdf",
  fileKey: "ocr-sources/owner/de_thi.pdf",
  fileSize: 2048,
  mimeType: "application/pdf",
  rawText: null,
  status: SourceStatus.PENDING,
  errorMessage: null,
};

describe("ocr.service", () => {
  it("throws NotFoundError and ForbiddenError on missing/foreign sources", async () => {
    vi.spyOn(prisma.source, "findUnique").mockResolvedValueOnce(null);
    await expect(runSourceOcr("missing", "owner")).rejects.toBeInstanceOf(
      NotFoundError,
    );

    vi.spyOn(prisma.source, "findUnique").mockResolvedValueOnce({
      ...basePdfSource,
      userId: "other",
    } as never);
    await expect(runSourceOcr("src-1", "owner")).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });

  it("rejects non-OCR structured files like JSON", async () => {
    vi.spyOn(prisma.source, "findUnique").mockResolvedValueOnce({
      ...basePdfSource,
      mimeType: "application/json",
    } as never);
    await expect(runSourceOcr("src-1", "owner")).rejects.toBeInstanceOf(
      BadRequestError,
    );
  });

  it("calls external DeepDoc + VietOCR worker with secret header and saves raw OCR text", async () => {
    vi.stubEnv("OCR_WORKER_URL", "https://ocr.example.a.run.app");
    vi.stubEnv("OCR_WORKER_SECRET", "worker-secret");

    vi.spyOn(prisma.source, "findUnique").mockResolvedValueOnce(
      basePdfSource as never,
    );
    const updateSpy = vi.spyOn(prisma.source, "update").mockResolvedValue({
      ...basePdfSource,
      status: SourceStatus.PROCESSING,
      rawText: "Câu 1: Thủ đô Việt Nam?",
    } as never);
    vi.spyOn(r2, "getR2ObjectBuffer").mockResolvedValueOnce(
      Buffer.from("%PDF-1.4"),
    );

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        status: "COMPLETED",
        raw_text: "Câu 1: Thủ đô Việt Nam?",
      }),
    } as Response);

    const res = await runSourceOcr("src-1", "owner");
    expect(res.ocrEngine).toBe("deepdoc-vietocr");
    expect(res.source.rawText).toContain("Thủ đô Việt Nam");
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://ocr.example.a.run.app/ocr/process",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          "X-OCR-Secret": "worker-secret",
        }),
      }),
    );
    expect(updateSpy).toHaveBeenCalledTimes(2);
  });

  it("falls back to Gemini Vision in auto mode when worker fails", async () => {
    vi.stubEnv("OCR_WORKER_URL", "https://ocr.example.a.run.app");
    vi.stubEnv("GEMINI_API_KEY", "test-gemini-key");
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    vi.spyOn(prisma.source, "findUnique").mockResolvedValueOnce(
      basePdfSource as never,
    );
    vi.spyOn(prisma.source, "update").mockResolvedValue({
      ...basePdfSource,
      status: SourceStatus.PROCESSING,
      rawText: "Câu 1: Gemini OCR",
    } as never);
    vi.spyOn(r2, "getR2ObjectBuffer").mockResolvedValueOnce(
      Buffer.from("%PDF-1.4"),
    );
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(
      new Error("Worker unreachable"),
    );
    vi.spyOn(aiParser, "extractRawTextWithGeminiMedia").mockResolvedValueOnce(
      "Câu 1: Gemini OCR",
    );

    const res = await runSourceOcr("src-1", "owner", { mode: "auto" });
    expect(res.ocrEngine).toBe("gemini-vision");
    expect(res.source.rawText).toBe("Câu 1: Gemini OCR");
    warnSpy.mockRestore();
  });

  it("updates raw OCR text during review stage", async () => {
    vi.spyOn(prisma.source, "findUnique").mockResolvedValueOnce(
      basePdfSource as never,
    );
    const updateSpy = vi.spyOn(prisma.source, "update").mockResolvedValueOnce({
      ...basePdfSource,
      status: SourceStatus.PROCESSING,
      rawText: "Văn bản đã sửa",
    } as never);

    const updated = await updateSourceRawOcrText(
      "src-1",
      "owner",
      "  Văn bản đã sửa  ",
    );
    expect(updated.rawText).toBe("Văn bản đã sửa");
    expect(updateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          rawText: "Văn bản đã sửa",
          status: SourceStatus.PROCESSING,
        }),
      }),
    );
  });

  it("parses raw OCR text with Gemini AI, marks COMPLETED, and cleans up temporary R2 object", async () => {
    vi.spyOn(prisma.source, "findUnique").mockResolvedValueOnce({
      ...basePdfSource,
      status: SourceStatus.PROCESSING,
      rawText: "Câu 1: 1+1=?\nA. 1\nB. 2",
    } as never);

    vi.spyOn(aiParser, "parseQuestionsWithGemini").mockResolvedValueOnce({
      topic: "Toán",
      questions: [
        {
          text: "1+1=?",
          type: "MULTIPLE_CHOICE",
          options: [
            { id: "A", text: "1" },
            { id: "B", text: "2" },
          ],
          correctAnswer: "B",
          points: 1,
        },
      ],
    });

    const updateSpy = vi.spyOn(prisma.source, "update").mockResolvedValueOnce({
      ...basePdfSource,
      status: SourceStatus.COMPLETED,
      fileKey: "",
    } as never);
    const delR2Spy = vi.spyOn(r2, "deleteR2Object").mockResolvedValueOnce(true);

    const result = await parseSourceWithAi("src-1", "owner");
    expect(result.questionsCount).toBe(1);
    expect(result.topic).toBe("Toán");
    expect(updateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: SourceStatus.COMPLETED,
          fileKey: "",
        }),
      }),
    );
    expect(delR2Spy).toHaveBeenCalledWith("ocr-sources/owner/de_thi.pdf");
  });
});
