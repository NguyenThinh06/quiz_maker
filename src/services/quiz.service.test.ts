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
      userId: "user1",
      questions: [
        { id: "q1", correctAnswer: "B", options: [{ id: "A" }, { id: "B" }] },
        {
          id: "q2",
          correctAnswer: "true",
          options: [{ id: "true" }, { id: "false" }],
        },
      ],
    } as never);

    vi.spyOn(prisma, "$transaction").mockImplementation(async (cb: unknown) => {
      const mockTx = {
        attempt: {
          create: vi.fn().mockResolvedValue({ id: "attempt-123" }),
        },
        attemptAnswer: {
          create: vi.fn().mockResolvedValue({ id: "ans-1" }),
          createMany: vi.fn().mockResolvedValue({ count: 2 }),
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

  it("getQuizForTaking allows unauthenticated guest when quiz is public", async () => {
    vi.spyOn(prisma.library, "findUnique").mockResolvedValueOnce({
      id: "lib-pub",
      userId: "user-author",
      name: "Toán học vui",
      topic: "Toán",
      isPublic: true,
      questions: [
        {
          id: "q-math",
          text: "1 + 1 = ?",
          type: "MULTIPLE_CHOICE",
          options: [{ id: "A", text: "2" }],
          correctAnswer: "A",
          explanation: "Hiển nhiên",
          orderIndex: 0,
        },
      ],
    } as never);

    const quiz = await getQuizForTaking("lib-pub", undefined);
    expect(quiz.library.isPublic).toBe(true);
    expect(quiz.questions.length).toBe(1);
  });

  it("getQuizForTaking rejects unauthenticated guest when quiz is private", async () => {
    vi.spyOn(prisma.library, "findUnique").mockResolvedValueOnce({
      id: "lib-priv",
      userId: "user-author",
      name: "Đề riêng tư",
      isPublic: false,
      questions: [],
    } as never);

    await expect(getQuizForTaking("lib-priv", undefined)).rejects.toThrow(
      "Vui lòng đăng nhập để làm đề thi riêng tư này.",
    );
  });

  it("submitQuiz records guest submission with guestName", async () => {
    vi.spyOn(prisma.library, "findUnique").mockResolvedValueOnce({
      id: "lib-pub",
      isPublic: true,
      userId: "author-1",
      questions: [
        { id: "q1", correctAnswer: "A", options: [{ id: "A" }, { id: "B" }] },
      ],
    } as never);

    let createdAttemptData: Record<string, unknown> = {};
    vi.spyOn(prisma, "$transaction").mockImplementation(async (cb: unknown) => {
      const mockTx = {
        attempt: {
          create: vi.fn().mockImplementation(({ data }) => {
            createdAttemptData = data;
            return Promise.resolve({
              id: "att-guest-1",
              guestName: data.guestName,
            });
          }),
        },
        attemptAnswer: {
          create: vi.fn().mockResolvedValue({ id: "ans-1" }),
          createMany: vi.fn().mockResolvedValue({ count: 2 }),
        },
      };
      return (cb as (tx: unknown) => Promise<unknown>)(mockTx);
    });

    const result = await submitQuiz(
      "lib-pub",
      null,
      [{ questionId: "q1", selectedAnswer: "A" }],
      new Date(),
      "Nguyễn Văn Khách",
    );

    expect(result.attemptId).toBe("att-guest-1");
    expect(result.guestName).toBe("Nguyễn Văn Khách");
    expect(createdAttemptData.userId).toBeNull();
    expect(createdAttemptData.guestName).toBe("Nguyễn Văn Khách");
  });

  it("submitQuiz grades FILL_IN_BLANK and DRAG_AND_DROP proportionally and rejects invalid chip IDs", async () => {
    vi.spyOn(prisma.library, "findUnique").mockResolvedValueOnce({
      id: "lib-tsa",
      isPublic: true,
      userId: "author-1",
      questions: [
        {
          id: "q-fill",
          type: "FILL_IN_BLANK",
          options: [],
          correctAnswer: '{"1":"2","2":"3"}',
          points: 1,
        },
        {
          id: "q-drag",
          type: "DRAG_AND_DROP",
          options: [
            { id: "1", text: "A" },
            { id: "2", text: "B" },
            { id: "3", text: "C" },
          ],
          correctAnswer: '{"1":"1","2":"2"}',
          points: 1,
        },
      ],
    } as never);

    vi.spyOn(prisma, "$transaction").mockImplementation(async (cb: unknown) => {
      const mockTx = {
        attempt: {
          create: vi.fn().mockResolvedValue({ id: "att-tsa" }),
        },
        attemptAnswer: {
          createMany: vi.fn().mockResolvedValue({ count: 2 }),
        },
      };
      return (cb as (tx: unknown) => Promise<unknown>)(mockTx);
    });

    const res = await submitQuiz("lib-tsa", "user1", [
      { questionId: "q-fill", selectedAnswer: '{"1":"2","2":"9"}' }, // 0.5/1
      { questionId: "q-drag", selectedAnswer: '{"1":"1","2":"2"}' }, // 1/1
    ]);
    expect(res.score).toBe(7.5); // 1.5/2 * 10
    expect(res.correctCount).toBe(1);

    vi.spyOn(prisma.library, "findUnique").mockResolvedValueOnce({
      id: "lib-tsa",
      isPublic: true,
      userId: "author-1",
      questions: [
        {
          id: "q-drag",
          type: "DRAG_AND_DROP",
          options: [{ id: "1", text: "A" }],
          correctAnswer: '{"1":"1"}',
          points: 1,
        },
      ],
    } as never);

    await expect(
      submitQuiz("lib-tsa", "user1", [
        { questionId: "q-drag", selectedAnswer: '{"1":"fake-chip"}' },
      ]),
    ).rejects.toThrow("Đáp án kéo thả không hợp lệ.");
  });
});
