import { describe, it, expect, vi } from "vitest";
import {
  parseQuestionsFromText,
  createLibraryFromMultipleSources,
} from "./ocr.service";
import { prisma } from "@/lib/db/prisma";

describe("ocr.service parseQuestionsFromText", () => {
  it("parses multiple choice questions with A, B, C, D options and explicit answer", () => {
    const sampleText = `
Câu 1: Thủ đô của Việt Nam là gì?
A. Hà Nội
B. TP. Hồ Chí Minh
C. Đà Nẵng
D. Cần Thơ
Đáp án: A

Câu 2: 2 + 2 bằng mấy?
A. 3
B. 4
C. 5
D. 6
Đáp án: B
`;

    const questions = parseQuestionsFromText(sampleText);
    expect(questions.length).toBe(2);

    expect(questions[0].text).toContain("Thủ đô của Việt Nam là gì?");
    expect(questions[0].options.length).toBe(4);
    expect(questions[0].correctAnswer).toBe("A");

    expect(questions[1].text).toContain("2 + 2 bằng mấy?");
    expect(questions[1].options.length).toBe(4);
    expect(questions[1].correctAnswer).toBe("B");
  });

  it("handles empty or whitespace text gracefully", () => {
    expect(parseQuestionsFromText("")).toEqual([]);
    expect(parseQuestionsFromText("   \n\n  ")).toEqual([]);
  });

  it("parses structured JSON format questions", () => {
    const jsonStr = JSON.stringify([
      {
        text: "Mặt trời mọc ở hướng nào?",
        type: "MULTIPLE_CHOICE",
        options: [
          { id: "A", text: "Đông" },
          { id: "B", text: "Tây" },
        ],
        correctAnswer: "A",
        explanation: "Hiện tượng tự nhiên",
      },
    ]);

    const questions = parseQuestionsFromText(jsonStr);
    expect(questions.length).toBe(1);
    expect(questions[0].text).toBe("Mặt trời mọc ở hướng nào?");
    expect(questions[0].correctAnswer).toBe("A");
    expect(questions[0].explanation).toBe("Hiện tượng tự nhiên");
  });

  it("parses CSV format questions including True/False questions", () => {
    const csvStr = `Câu hỏi,Loại câu,Lựa chọn A,Lựa chọn B,Lựa chọn C,Lựa chọn D,Đáp án đúng,Lời giải thích
"Thủ đô của Việt Nam là gì?",MULTIPLE_CHOICE,"Hà Nội","TP. Hồ Chí Minh","Đà Nẵng","Cần Thơ",A,"Hà Nội là thủ đô."
"Mặt trời mọc ở hướng Tây đúng hay sai?",TRUE_FALSE,"Đúng","Sai","","",false,"Mặt trời mọc ở hướng Đông."`;

    const questions = parseQuestionsFromText(csvStr);
    expect(questions.length).toBe(2);

    expect(questions[0].text).toBe("Thủ đô của Việt Nam là gì?");
    expect(questions[0].type).toBe("MULTIPLE_CHOICE");
    expect(questions[0].correctAnswer).toBe("A");

    expect(questions[1].text).toBe("Mặt trời mọc ở hướng Tây đúng hay sai?");
    expect(questions[1].type).toBe("TRUE_FALSE");
    expect(questions[1].correctAnswer).toBe("false");
    expect(questions[1].options.length).toBe(2);
  });

  it("parses True/False questions from text format", () => {
    const text = `
Câu 1: Trái Đất quay xung quanh Mặt Trời đúng hay sai?
A. Đúng
B. Sai
Đáp án: Đúng
Giải thích: Chuyển động quay quanh Mặt Trời.
`;
    const questions = parseQuestionsFromText(text);
    expect(questions.length).toBe(1);
    expect(questions[0].type).toBe("TRUE_FALSE");
    expect(questions[0].correctAnswer).toBe("true");
  });

  it("createLibraryFromMultipleSources uses batch createMany and preserves isPublic", async () => {
    vi.spyOn(prisma.source, "findMany").mockResolvedValueOnce([
      {
        id: "src1",
        userId: "u1",
        fileName: "quiz.json",
        rawText: JSON.stringify([
          {
            text: "Q1",
            type: "MULTIPLE_CHOICE",
            options: [{ id: "A", text: "opt" }],
            correctAnswer: "A",
          },
          {
            text: "Q2",
            type: "MULTIPLE_CHOICE",
            options: [{ id: "B", text: "opt2" }],
            correctAnswer: "B",
          },
        ]),
      },
    ] as never);

    let createManyCalledWith: unknown = null;
    let libraryCreatedWith: unknown = null;

    vi.spyOn(prisma, "$transaction").mockImplementation(async (cb: unknown) => {
      const mockTx = {
        library: {
          create: vi.fn().mockImplementation(({ data }) => {
            libraryCreatedWith = data;
            return Promise.resolve({ id: "lib-new", ...data });
          }),
        },
        question: {
          createMany: vi.fn().mockImplementation(({ data }) => {
            createManyCalledWith = data;
            return Promise.resolve({ count: data.length });
          }),
        },
        source: {
          updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        },
      };
      return (cb as (tx: unknown) => Promise<unknown>)(mockTx);
    });

    const result = await createLibraryFromMultipleSources(
      ["src1"],
      "u1",
      "Thư viện từ JSON",
      "Chuyên đề RISC-V",
      true, // isPublic = true
    );

    expect(result.id).toBe("lib-new");
    expect((libraryCreatedWith as { isPublic: boolean }).isPublic).toBe(true);
    expect(Array.isArray(createManyCalledWith)).toBe(true);
    expect((createManyCalledWith as unknown[]).length).toBe(2);
  });
});
