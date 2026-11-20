import { describe, it, expect, vi } from "vitest";
import {
  getAttemptDetails,
  deleteAttempt,
  deleteAttempts,
  NotFoundError,
  ForbiddenError,
} from "./results.service";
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
      library: { userId: "other_author" },
    } as never);

    await expect(getAttemptDetails("attempt1", "my_user")).rejects.toThrow(
      "Bạn không có quyền xem kết quả này.",
    );
  });

  it("allows unauthenticated viewer to view guest attempt", async () => {
    vi.spyOn(prisma.attempt, "findUnique").mockResolvedValueOnce({
      id: "guest-attempt-1",
      userId: null,
      guestName: "Học sinh A",
      libraryId: "lib1",
      score: 8,
      totalQuestions: 10,
      correctCount: 8,
      startedAt: new Date(),
      completedAt: new Date(),
      library: {
        name: "Khoa học",
        topic: "Vật lý",
        userId: "teacher-1",
        isPublic: true,
      },
      answers: [],
    } as never);

    const res = await getAttemptDetails("guest-attempt-1", undefined);
    expect(res.id).toBe("guest-attempt-1");
    expect(res.guestName).toBe("Học sinh A");
    expect(res.isGuest).toBe(true);
  });

  it("allows exam creator to view student attempt for an exam on private library", async () => {
    vi.spyOn(prisma.attempt, "findUnique").mockResolvedValueOnce({
      id: "exam-attempt-1",
      userId: "student-1",
      libraryId: "lib1",
      examId: "exam-1",
      score: 9,
      totalQuestions: 10,
      correctCount: 9,
      startedAt: new Date(),
      completedAt: new Date(),
      library: {
        name: "Lịch sử",
        topic: null,
        userId: "teacher-1",
        isPublic: false,
      },
      exam: {
        id: "exam-1",
        title: "Kiểm tra 15 phút Sử",
        shareCode: "his123",
        creatorId: "teacher-1",
      },
      answers: [],
    } as never);

    const res = await getAttemptDetails("exam-attempt-1", "teacher-1");
    expect(res.id).toBe("exam-attempt-1");
    expect(res.examTitle).toBe("Kiểm tra 15 phút Sử");
    expect(res.isExamCreator).toBe(true);
  });

  it("allows guest to view their exam attempt even when library is private", async () => {
    vi.spyOn(prisma.attempt, "findUnique").mockResolvedValueOnce({
      id: "exam-attempt-guest",
      userId: null,
      guestName: "Khách 1",
      libraryId: "lib1",
      examId: "exam-1",
      score: 7,
      totalQuestions: 10,
      correctCount: 7,
      startedAt: new Date(),
      completedAt: new Date(),
      library: {
        name: "Địa lý",
        topic: null,
        userId: "teacher-1",
        isPublic: false,
      },
      exam: {
        id: "exam-1",
        title: "Kiểm tra Địa",
        shareCode: "geo123",
        creatorId: "teacher-1",
      },
      answers: [],
    } as never);

    const res = await getAttemptDetails("exam-attempt-guest", undefined);
    expect(res.id).toBe("exam-attempt-guest");
    expect(res.isGuest).toBe(true);
    expect(res.examShareCode).toBe("geo123");
  });

  it("deleteAttempt deletes attempt when owned by user", async () => {
    vi.spyOn(prisma.attempt, "findUnique").mockResolvedValueOnce({
      id: "att-1",
      userId: "user-1",
    } as never);
    vi.spyOn(prisma.attempt, "delete").mockResolvedValueOnce({
      id: "att-1",
    } as never);

    const res = await deleteAttempt("att-1", "user-1");
    expect(res.id).toBe("att-1");
    expect(prisma.attempt.delete).toHaveBeenCalledWith({
      where: { id: "att-1" },
    });
  });

  it("deleteAttempt throws NotFoundError when attempt does not exist", async () => {
    vi.spyOn(prisma.attempt, "findUnique").mockResolvedValueOnce(null);

    await expect(deleteAttempt("att-missing", "user-1")).rejects.toThrow(
      NotFoundError,
    );
  });

  it("deleteAttempt throws ForbiddenError when user does not own attempt", async () => {
    vi.spyOn(prisma.attempt, "findUnique").mockResolvedValueOnce({
      id: "att-1",
      userId: "user-2",
    } as never);

    await expect(deleteAttempt("att-1", "user-1")).rejects.toThrow(
      ForbiddenError,
    );
  });

  it("deleteAttempts bulk deletes attempts for user", async () => {
    vi.spyOn(prisma.attempt, "deleteMany").mockResolvedValueOnce({
      count: 3,
    } as never);

    const res = await deleteAttempts(["att-1", "att-2", "att-3"], "user-1");
    expect(res.count).toBe(3);
    expect(prisma.attempt.deleteMany).toHaveBeenCalledWith({
      where: {
        id: { in: ["att-1", "att-2", "att-3"] },
        userId: "user-1",
      },
    });
  });
});
