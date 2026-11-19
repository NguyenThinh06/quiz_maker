import { describe, it, expect, vi } from "vitest";
import { getAttemptDetails } from "./results.service";
import { prisma } from "@/lib/db/prisma";

describe("results.service", () => {
  it("getAttemptDetails calculates duration and formats question answers", async () => {
    const startedAt = new Date("2026-11-20T00:00:00Z");
    const completedAt = new Date("2026-11-20T00:01:30Z"); // 90 seconds

    vi.spyOn(prisma.attempt, "findUnique").mockResolvedValueOnce({
      id: "attempt1",
      userId: "u1",
      libraryId: "lib1",
      score: 10,
      totalQuestions: 1,
      correctCount: 1,
      startedAt,
      completedAt,
      library: { name: "Toán", topic: "Đại số" },
      answers: [
        {
          questionId: "q1",
          selectedAnswer: "A",
          isCorrect: true,
          question: {
            text: "1 + 1 = ?",
            type: "MULTIPLE_CHOICE",
            options: [
              { id: "A", text: "2" },
              { id: "B", text: "3" },
            ],
            correctAnswer: "A",
            explanation: "Cơ bản",
          },
        },
      ],
    } as never);

    const res = await getAttemptDetails("attempt1", "u1");
    expect(res.libraryName).toBe("Toán");
    expect(res.score).toBe(10);
    expect(res.durationSeconds).toBe(90);
    expect(res.percentage).toBe(100);
    expect(res.answers[0].isCorrect).toBe(true);
    expect(res.answers[0].correctAnswer).toBe("A");
  });

  it("throws forbidden if user does not own attempt", async () => {
    vi.spyOn(prisma.attempt, "findUnique").mockResolvedValueOnce({
      id: "attempt1",
      userId: "other_user",
    } as never);

    await expect(getAttemptDetails("attempt1", "my_user")).rejects.toThrow(
      "Bạn không có quyền xem kết quả này.",
    );
  });
});
