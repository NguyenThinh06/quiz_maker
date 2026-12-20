import { beforeEach, describe, expect, it, vi } from "vitest";
import { QuestionType } from "@prisma/client";
import {
  extractRawTextWithGeminiMedia,
  parseQuestionsWithGemini,
} from "./ai-parser.service";
import { BadRequestError } from "@/lib/errors";

beforeEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("ai-parser.service (Google Gemini Structured Output)", () => {
  it("throws BadRequestError when GEMINI_API_KEY is missing", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    await expect(
      parseQuestionsWithGemini("Câu 1: 1 + 1 = ?\nA. 1\nB. 2"),
    ).rejects.toBeInstanceOf(BadRequestError);
  });

  it("throws BadRequestError on empty text without calling fetch", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    await expect(parseQuestionsWithGemini("   ")).rejects.toBeInstanceOf(
      BadRequestError,
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("parses multiple-choice, 4-item true-false, short-answer and normalizes KaTeX", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("GEMINI_MODEL", "gemini-3.8-flash");

    const aiPayload = {
      topic: "Toán học",
      questions: [
        {
          type: "MULTIPLE_CHOICE",
          text: "Câu 1: Giải phương trình $x^2 - 4 = 0$",
          options: [
            { id: "A", text: "A. $x = 2$" },
            { id: "B", text: "$x = \\pm 2$" },
          ],
          correctAnswer: "B",
          points: 1,
          explanation: "x^2 = 4 suy ra x = ±2",
        },
        {
          type: "TRUE_FALSE",
          text: "Xét tính đúng sai các mệnh đề sau:",
          options: [
            { id: "A", text: "Số 2 là số nguyên tố chẵn duy nhất." },
            { id: "B", text: "1 là số nguyên tố." },
          ],
          correctAnswer: '{"a":true,"b":false}',
          points: 1,
        },
        {
          type: "SHORT_ANSWER",
          text: "Giá trị của 15 + 27 bằng bao nhiêu?",
          options: [],
          correctAnswer: "42",
          points: 0.5,
        },
      ],
    };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [{ text: JSON.stringify(aiPayload) }],
            },
          },
        ],
      }),
    } as Response);

    const result = await parseQuestionsWithGemini("Raw OCR exam text...");
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          "x-goog-api-key": "test-key",
        }),
      }),
    );

    expect(result.topic).toBe("Toán học");
    expect(result.questions).toHaveLength(3);

    expect(result.questions[0].type).toBe(QuestionType.MULTIPLE_CHOICE);
    expect(result.questions[0].text).toBe("Giải phương trình $x^2 - 4 = 0$");
    expect(result.questions[0].options[0].text).toBe("$x = 2$");
    expect(result.questions[0].correctAnswer).toBe("B");

    expect(result.questions[1].type).toBe(QuestionType.TRUE_FALSE);
    expect(result.questions[1].options[0].id).toBe("a");
    expect(result.questions[1].options[1].id).toBe("b");

    expect(result.questions[2].type).toBe(QuestionType.SHORT_ANSWER);
    expect(result.questions[2].options).toEqual([]);
    expect(result.questions[2].correctAnswer).toBe("42");
  });

  it("handles Gemini API HTTP error safely and falls back on 503", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        json: async () => ({
          error: { message: "Overloaded" },
        }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      questions: [
                        {
                          type: "SHORT_ANSWER",
                          text: "1 + 1?",
                          options: [],
                          correctAnswer: "2",
                        },
                      ],
                    }),
                  },
                ],
              },
            },
          ],
        }),
      } as Response);

    const res = await parseQuestionsWithGemini("Câu 1: 1 + 1?");
    expect(res.questions).toHaveLength(1);
    expect(res.questions[0].correctAnswer).toBe("2");

    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({
        error: { message: "Quota exceeded" },
      }),
    } as Response);

    await expect(parseQuestionsWithGemini("Câu 1: Test")).rejects.toThrow(
      /Quota exceeded/,
    );
  });

  it("extracts raw text from media buffer via Gemini multimodal", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [{ text: "Câu 1: Thủ đô Việt Nam?\nA. Hà Nội\nB. Huế" }],
            },
          },
        ],
      }),
    } as Response);

    const raw = await extractRawTextWithGeminiMedia(
      Buffer.from("fake-png"),
      "image/png",
    );
    expect(raw).toContain("Hà Nội");
  });

  it("parses FILL_IN_BLANK and DRAG_AND_DROP questions from Gemini output", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    const aiPayload = {
      topic: "TSA Toán",
      questions: [
        {
          type: "FILL_IN_BLANK",
          text: "GTNN của $y = x^2 - 4x + 3$ là {{1}}.",
          options: [{ id: "ignored", text: "should drop" }],
          correctAnswer: '{"1":"-1"}',
          points: 1,
        },
        {
          type: "DRAG_AND_DROP",
          text: "Số chẵn là {{1}}, số lẻ là {{2}}.",
          options: [
            { id: "", text: "2" },
            { id: "", text: "3" },
            { id: "", text: "5" },
          ],
          correctAnswer: '{"1":"1","2":"2"}',
          points: 1,
        },
      ],
    };

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [{ text: JSON.stringify(aiPayload) }],
            },
          },
        ],
      }),
    } as Response);

    const result = await parseQuestionsWithGemini("Đề TSA mẫu...");
    expect(result.questions).toHaveLength(2);
    expect(result.questions[0].type).toBe(QuestionType.FILL_IN_BLANK);
    expect(result.questions[0].options).toEqual([]);
    expect(result.questions[1].type).toBe(QuestionType.DRAG_AND_DROP);
    expect(result.questions[1].options.map((o) => o.id)).toEqual([
      "1",
      "2",
      "3",
    ]);
  });
});
