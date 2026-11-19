import { describe, it, expect, vi } from "vitest";
import { getQuizForTaking, submitQuiz } from "./quiz.service";
import { prisma } from "@/lib/db/prisma";

describe("quiz.service", () => {
  it("getQuizForTaking hides correct answers and explanations", async () => {
    vi.spyOn(prisma.library, "findUnique").mockResolvedValueOnce({
      id: "lib1",
      userId: "user1",
      name: "Đề thi Sử",
      topic: "Lịch sử",
      description: "Đề thi mẫu",
      createdAt: new Date(),
      updatedAt: new Date(),
      questions: [
        {
          id: "q1",
          libraryId: "lib1",
          text: "Chiến thắng Điện Biên Phủ năm nào?",
          type: "MULTIPLE_CHOICE",
          options: [
            { id: "A", text: "1945" },
            { id: "B", text: "1954" },
            { id: "C", text: "1975" },
          ],
          correctAnswer: "B",
          explanation: "Năm 1954 lừng lẫy năm châu chấn động địa cầu.",
          orderIndex: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
    } as never);

    const quiz = await getQuizForTaking("lib1", "user1");
    expect(quiz.library.name).toBe("Đề thi Sử");
    expect(quiz.questions.length).toBe(1);
    expect(quiz.questions[0].text).toBe("Chiến thắng Điện Biên Phủ năm nào?");
    expect("correctAnswer" in quiz.questions[0]).toBe(false);
    expect("explanation" in quiz.questions[0]).toBe(false);
  });

  it("submitQuiz computes correct scores and records attempt", async () => {
    vi.spyOn(prisma.library, "findUnique").mockResolvedValueOnce({
      id: "lib1",
      questions: [
        { id: "q1", correctAnswer: "B" },
        { id: "q2", correctAnswer: "true" },
      ],
    } as never);

    vi.spyOn(prisma, "$transaction").mockImplementation(async (cb: unknown) => {
      const mockTx = {
        attempt: {
          create: vi.fn().mockResolvedValue({ id: "attempt-123" }),
        },
        attemptAnswer: {
          create: vi.fn().mockResolvedValue({ id: "ans-1" }),
        },
      };
      return (cb as (tx: unknown) => Promise<unknown>)(mockTx);
    });

    const result = await submitQuiz("lib1", "user1", [
      { questionId: "q1", selectedAnswer: "B" },
      { questionId: "q2", selectedAnswer: "false" },
    ]);

    expect(result.attemptId).toBe("attempt-123");
    expect(result.totalQuestions).toBe(2);
    expect(result.correctCount).toBe(1);
    expect(result.score).toBe(5); // 1/2 * 10 = 5
  });
});
