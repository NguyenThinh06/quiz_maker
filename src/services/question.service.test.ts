import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma, QuestionType } from "@/lib/db/prisma";
import { createLibrary } from "@/services/library.service";
import {
  createQuestion,
  getQuestionsByLibrary,
  getQuestionById,
  updateQuestion,
  deleteQuestion,
  NotFoundError,
  ForbiddenError,
} from "./question.service";

describe("Question Service (Manual Questions CRUD & Ownership)", () => {
  let userAId: string;
  let userBId: string;
  let libraryAId: string;
  let testQuestionId: string;

  beforeAll(async () => {
    if (process.env.CI) return;

    try {
      const userA = await prisma.user.create({
        data: {
          email: `q-user-a-${Date.now()}@test.com`,
          name: "Teacher QA",
        },
      });
      userAId = userA.id;

      const userB = await prisma.user.create({
        data: {
          email: `q-user-b-${Date.now()}@test.com`,
          name: "Teacher QB",
        },
      });
      userBId = userB.id;

      const libA = await createLibrary(userAId, {
        name: "Thư viện kiểm tra Toán",
        topic: "Đại số",
      });
      libraryAId = libA.id;
    } catch (err) {
      console.warn("DB not ready for question service tests", err);
    }
  });

  afterAll(async () => {
    if (process.env.CI) return;
    try {
      if (userAId) {
        await prisma.user.delete({ where: { id: userAId } }).catch(() => {});
      }
      if (userBId) {
        await prisma.user.delete({ where: { id: userBId } }).catch(() => {});
      }
      await prisma.$disconnect();
    } catch {}
  });

  it("creates a multiple choice question in library for owner", async () => {
    if (process.env.CI || !userAId || !libraryAId) return;

    const q = await createQuestion(libraryAId, userAId, {
      text: "Nghiệm của phương trình 2x - 4 = 0 là gì?",
      type: QuestionType.MULTIPLE_CHOICE,
      options: [
        { id: "A", text: "x = 1" },
        { id: "B", text: "x = 2" },
        { id: "C", text: "x = 3" },
        { id: "D", text: "x = 4" },
      ],
      correctAnswer: "B",
      explanation: "2x = 4 => x = 2.",
      orderIndex: 1,
    });

    expect(q.id).toBeDefined();
    expect(q.libraryId).toBe(libraryAId);
    expect(q.correctAnswer).toBe("B");
    expect(q.orderIndex).toBe(1);

    testQuestionId = q.id;
  });

  it("lists questions for library owner", async () => {
    if (process.env.CI || !userAId || !libraryAId) return;

    const list = await getQuestionsByLibrary(libraryAId, userAId);
    expect(list.length).toBeGreaterThanOrEqual(1);
    expect(list.some((q) => q.id === testQuestionId)).toBe(true);
  });

  it("forbids non-owner from listing questions in library", async () => {
    if (process.env.CI || !userBId || !libraryAId) return;

    await expect(getQuestionsByLibrary(libraryAId, userBId)).rejects.toThrow(
      ForbiddenError,
    );
  });

  it("forbids non-owner from adding questions to library", async () => {
    if (process.env.CI || !userBId || !libraryAId) return;

    await expect(
      createQuestion(libraryAId, userBId, {
        text: "Câu hỏi bất hợp pháp",
        type: QuestionType.MULTIPLE_CHOICE,
        options: [
          { id: "A", text: "Opt 1" },
          { id: "B", text: "Opt 2" },
        ],
        correctAnswer: "A",
        orderIndex: 2,
      }),
    ).rejects.toThrow(ForbiddenError);
  });

  it("retrieves question by ID for owner", async () => {
    if (process.env.CI || !userAId || !testQuestionId) return;

    const q = await getQuestionById(testQuestionId, userAId);
    expect(q.id).toBe(testQuestionId);
    expect(q.correctAnswer).toBe("B");
  });

  it("forbids non-owner from retrieving question by ID", async () => {
    if (process.env.CI || !userBId || !testQuestionId) return;

    await expect(getQuestionById(testQuestionId, userBId)).rejects.toThrow(
      ForbiddenError,
    );
  });

  it("updates question for owner and forbids non-owner", async () => {
    if (process.env.CI || !userAId || !userBId || !testQuestionId) return;

    await expect(
      updateQuestion(testQuestionId, userBId, {
        text: "Tấn công sửa câu hỏi",
      }),
    ).rejects.toThrow(ForbiddenError);

    const updated = await updateQuestion(testQuestionId, userAId, {
      text: "Nghiệm của phương trình 2x - 4 = 0 (cập nhật) là?",
      explanation: "Giải thích đã được cập nhật chi tiết hơn.",
    });

    expect(updated.text).toContain("(cập nhật)");
    expect(updated.explanation).toContain("chi tiết hơn");
  });

  it("deletes question for owner and forbids non-owner", async () => {
    if (process.env.CI || !userAId || !userBId || !testQuestionId) return;

    await expect(deleteQuestion(testQuestionId, userBId)).rejects.toThrow(
      ForbiddenError,
    );

    const deleted = await deleteQuestion(testQuestionId, userAId);
    expect(deleted.id).toBe(testQuestionId);

    await expect(getQuestionById(testQuestionId, userAId)).rejects.toThrow(
      NotFoundError,
    );
  });
});
