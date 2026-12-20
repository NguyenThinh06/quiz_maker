import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/db/prisma";
import { updateQuestionAndRegrade } from "./question.service";

const baseQuestion = {
  id: "q1",
  libraryId: "lib1",
  text: "2 + 2 = ?",
  imageUrl: null,
  type: "MULTIPLE_CHOICE" as const,
  options: [
    { id: "A", text: "3" },
    { id: "B", text: "4" },
  ],
  correctAnswer: "A",
  points: 1,
  orderIndex: 0,
  explanation: null,
  library: { userId: "teacher1" },
};

const otherQuestion = {
  id: "q2",
  libraryId: "lib1",
  text: "3 + 3 = ?",
  imageUrl: null,
  type: "MULTIPLE_CHOICE" as const,
  options: [
    { id: "A", text: "6" },
    { id: "B", text: "5" },
  ],
  correctAnswer: "A",
  points: 1,
  orderIndex: 1,
  explanation: null,
};

describe("updateQuestionAndRegrade", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("skips re-grading when only text or explanation changes", async () => {
    vi.spyOn(prisma.question, "findUnique").mockResolvedValue(
      baseQuestion as never,
    );
    vi.spyOn(prisma.question, "update").mockResolvedValue({
      ...baseQuestion,
      text: "2 + 2 bằng mấy?",
    } as never);
    const findAnswersSpy = vi.spyOn(prisma.attemptAnswer, "findMany");

    const result = await updateQuestionAndRegrade("q1", "teacher1", {
      text: "2 + 2 bằng mấy?",
    });

    expect(result.regradedAttemptsCount).toBe(0);
    expect(findAnswersSpy).not.toHaveBeenCalled();
  });

  it("re-grades affected attempts and preserves PENALIZED and INVALID statuses", async () => {
    const updatedQ1 = {
      ...baseQuestion,
      correctAnswer: "B",
    };

    vi.spyOn(prisma.question, "findUnique").mockResolvedValue(
      baseQuestion as never,
    );
    vi.spyOn(prisma.question, "update").mockResolvedValue(updatedQ1 as never);
    vi.spyOn(prisma.attemptAnswer, "findMany").mockResolvedValue([
      { attemptId: "att-valid" },
      { attemptId: "att-penalized" },
      { attemptId: "att-invalid" },
    ] as never);

    vi.spyOn(prisma.attempt, "findMany").mockResolvedValue([
      {
        id: "att-valid",
        reviewStatus: "VALID",
        penaltyPoints: 0,
        answers: [
          {
            id: "aa-1",
            questionId: "q1",
            selectedAnswer: "B",
            isCorrect: false,
            earnedPoints: 0,
            question: updatedQ1,
          },
          {
            id: "aa-2",
            questionId: "q2",
            selectedAnswer: "A",
            isCorrect: true,
            earnedPoints: 1,
            question: otherQuestion,
          },
        ],
      },
      {
        id: "att-penalized",
        reviewStatus: "PENALIZED",
        penaltyPoints: 1.5,
        answers: [
          {
            id: "aa-3",
            questionId: "q1",
            selectedAnswer: "B",
            isCorrect: false,
            earnedPoints: 0,
            question: updatedQ1,
          },
          {
            id: "aa-4",
            questionId: "q2",
            selectedAnswer: "A",
            isCorrect: true,
            earnedPoints: 1,
            question: otherQuestion,
          },
        ],
      },
      {
        id: "att-invalid",
        reviewStatus: "INVALID",
        penaltyPoints: 0,
        answers: [
          {
            id: "aa-5",
            questionId: "q1",
            selectedAnswer: "B",
            isCorrect: false,
            earnedPoints: 0,
            question: updatedQ1,
          },
          {
            id: "aa-6",
            questionId: "q2",
            selectedAnswer: "B",
            isCorrect: false,
            earnedPoints: 0,
            question: otherQuestion,
          },
        ],
      },
    ] as never);

    const answerUpdates: Array<{ where: unknown; data: unknown }> = [];
    const attemptUpdates: Array<{ where: unknown; data: unknown }> = [];

    vi.spyOn(prisma, "$transaction").mockImplementation((async (
      cb: (tx: unknown) => Promise<unknown>,
    ) => {
      const tx = {
        attemptAnswer: {
          update: vi.fn(async (args) => {
            answerUpdates.push(args);
            return args;
          }),
        },
        attempt: {
          update: vi.fn(async (args) => {
            attemptUpdates.push(args);
            return args;
          }),
        },
      };
      return cb(tx);
    }) as never);

    const result = await updateQuestionAndRegrade("q1", "teacher1", {
      correctAnswer: "B",
    });

    expect(result.regradedAttemptsCount).toBe(3);
    expect(answerUpdates).toEqual([
      { where: { id: "aa-1" }, data: { isCorrect: true, earnedPoints: 1 } },
      { where: { id: "aa-3" }, data: { isCorrect: true, earnedPoints: 1 } },
      { where: { id: "aa-5" }, data: { isCorrect: true, earnedPoints: 1 } },
    ]);
    expect(attemptUpdates).toEqual([
      {
        where: { id: "att-valid" },
        data: { score: 10, originalScore: 10, correctCount: 2 },
      },
      {
        where: { id: "att-penalized" },
        data: { score: 8.5, originalScore: 10, correctCount: 2 },
      },
      {
        where: { id: "att-invalid" },
        data: { score: 0, originalScore: 5, correctCount: 1 },
      },
    ]);
  });

  it("re-grades FILL_IN_BLANK attempts proportionally when answer key changes", async () => {
    const fillQuestion = {
      id: "q-fill",
      libraryId: "lib1",
      text: "A={{1}}, B={{2}}",
      imageUrl: null,
      type: "FILL_IN_BLANK" as const,
      options: [],
      correctAnswer: '{"1":"1","2":"2"}',
      points: 2,
      orderIndex: 0,
      explanation: null,
      library: { userId: "teacher1" },
    };
    const updatedFill = {
      ...fillQuestion,
      correctAnswer: '{"1":"1","2":"3"}',
    };

    vi.spyOn(prisma.question, "findUnique").mockResolvedValue(
      fillQuestion as never,
    );
    vi.spyOn(prisma.question, "update").mockResolvedValue(updatedFill as never);
    vi.spyOn(prisma.attemptAnswer, "findMany").mockResolvedValue([
      { attemptId: "att-1" },
    ] as never);
    vi.spyOn(prisma.attempt, "findMany").mockResolvedValue([
      {
        id: "att-1",
        reviewStatus: "VALID",
        penaltyPoints: 0,
        answers: [
          {
            id: "aa-fill",
            questionId: "q-fill",
            selectedAnswer: '{"1":"1","2":"2"}',
            isCorrect: true,
            earnedPoints: 2,
            question: updatedFill,
          },
        ],
      },
    ] as never);

    const answerUpdates: Array<{ where: unknown; data: unknown }> = [];
    const attemptUpdates: Array<{ where: unknown; data: unknown }> = [];
    vi.spyOn(prisma, "$transaction").mockImplementation((async (
      cb: (tx: unknown) => Promise<unknown>,
    ) => {
      const tx = {
        attemptAnswer: {
          update: vi.fn(async (args) => {
            answerUpdates.push(args);
            return args;
          }),
        },
        attempt: {
          update: vi.fn(async (args) => {
            attemptUpdates.push(args);
            return args;
          }),
        },
      };
      return cb(tx);
    }) as never);

    const res = await updateQuestionAndRegrade("q-fill", "teacher1", {
      correctAnswer: '{"1":"1","2":"3"}',
    });

    expect(res.regradedAttemptsCount).toBe(1);
    expect(answerUpdates).toEqual([
      {
        where: { id: "aa-fill" },
        data: { isCorrect: false, earnedPoints: 1 },
      },
    ]);
    expect(attemptUpdates).toEqual([
      {
        where: { id: "att-1" },
        data: { score: 5, originalScore: 5, correctCount: 0 },
      },
    ]);
  });
});
