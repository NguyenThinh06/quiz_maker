import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  createExam,
  getExamForTaking,
  submitExamAttempt,
  getExamRanking,
  getExamsByUser,
  reviewExamAttempt,
} from "./exam.service";
import { prisma } from "@/lib/db/prisma";
import { NotFoundError, ForbiddenError } from "@/lib/errors";

describe("exam.service", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("createExam", () => {
    it("creates an exam with subset of questions and unique share code", async () => {
      vi.spyOn(prisma.library, "findUnique").mockResolvedValueOnce({
        id: "lib1",
        userId: "teacher1",
        questions: [{ id: "q1" }, { id: "q2" }, { id: "q3" }, { id: "q4" }],
      } as never);

      vi.spyOn(prisma.exam, "findUnique").mockResolvedValueOnce(null);

      const mockExam = {
        id: "exam1",
        libraryId: "lib1",
        creatorId: "teacher1",
        title: "Kiểm tra 15p",
        questionCount: 2,
        questionIds: ["q1", "q2"],
        timeLimitMinutes: 15,
        shuffleQuestions: true,
        shuffleOptions: false,
        shareCode: "abc12345",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        library: { id: "lib1", name: "Toán 12", topic: "Giải tích" },
      };

      vi.spyOn(prisma.exam, "create").mockResolvedValueOnce(mockExam as never);

      const result = await createExam("teacher1", {
        libraryId: "lib1",
        title: "Kiểm tra 15p",
        questionCount: 2,
        timeLimitMinutes: 15,
        shuffleQuestions: true,
        shuffleOptions: false,
      });

      expect(result.id).toBe("exam1");
      expect(result.shareCode).toBe("abc12345");
      expect(result.questionCount).toBe(2);
    });

    it("throws ForbiddenError if user does not own the library", async () => {
      vi.spyOn(prisma.library, "findUnique").mockResolvedValueOnce({
        id: "lib1",
        userId: "different_user",
        questions: [{ id: "q1" }],
      } as never);

      await expect(
        createExam("teacher1", {
          libraryId: "lib1",
          title: "Kiểm tra",
          questionCount: 1,
          timeLimitMinutes: 10,
          shuffleQuestions: true,
          shuffleOptions: false,
        }),
      ).rejects.toThrow(ForbiddenError);
    });
  });

  describe("getExamForTaking", () => {
    it("returns safe questions without leaking correct answers even if library is private", async () => {
      vi.spyOn(prisma.exam, "findUnique").mockResolvedValueOnce({
        id: "exam1",
        shareCode: "testcode",
        title: "Đề thi thử",
        description: null,
        questionCount: 2,
        questionIds: ["q1", "q2"],
        timeLimitMinutes: 20,
        shuffleQuestions: true,
        shuffleOptions: false,
        isActive: true,
        libraryId: "lib1",
        library: { id: "lib1", name: "Văn 12", topic: null, isPublic: false },
        creator: { id: "teacher1", name: "Thầy Hùng", username: "thayhung" },
      } as never);

      vi.spyOn(prisma.question, "findMany").mockResolvedValueOnce([
        {
          id: "q1",
          libraryId: "lib1",
          text: "Tác giả bài thơ Tây Tiến là ai?",
          type: "MULTIPLE_CHOICE",
          options: [
            { id: "A", text: "Quang Dũng" },
            { id: "B", text: "Tố Hữu" },
          ],
          correctAnswer: "A",
          explanation: "Quang Dũng sáng tác năm 1948",
          orderIndex: 0,
        },
      ] as never);

      const examData = await getExamForTaking("testcode");
      expect(examData.title).toBe("Đề thi thử");
      expect(examData.library.isPublic).toBe(false);
      expect(examData.questions.length).toBe(1);
      expect("correctAnswer" in examData.questions[0]).toBe(false);
      expect("explanation" in examData.questions[0]).toBe(false);
    });

    it("throws NotFoundError if exam does not exist or is inactive", async () => {
      vi.spyOn(prisma.exam, "findUnique").mockResolvedValueOnce(null);
      await expect(getExamForTaking("nonexistent")).rejects.toThrow(
        NotFoundError,
      );
    });
  });

  describe("submitExamAttempt & getExamRanking", () => {
    it("submits exam attempt and correctly calculates score", async () => {
      vi.spyOn(prisma.exam, "findUnique").mockResolvedValueOnce({
        id: "exam1",
        shareCode: "testcode",
        libraryId: "lib1",
        questionIds: ["q1", "q2"],
        isActive: true,
        library: { id: "lib1" },
      } as never);

      vi.spyOn(prisma.question, "findMany").mockResolvedValueOnce([
        { id: "q1", correctAnswer: "A", options: [{ id: "A" }, { id: "B" }] },
        { id: "q2", correctAnswer: "B", options: [{ id: "A" }, { id: "B" }] },
      ] as never);

      vi.spyOn(prisma, "$transaction").mockImplementation(
        async (cb: unknown) => {
          const mockTx = {
            attempt: {
              create: vi.fn().mockResolvedValue({
                id: "att-1",
                guestName: "Học sinh A",
              }),
            },
            attemptAnswer: {
              create: vi.fn().mockResolvedValue({}),
              createMany: vi.fn().mockResolvedValue({ count: 2 }),
            },
          };
          return (cb as (tx: unknown) => unknown)(mockTx);
        },
      );

      const result = await submitExamAttempt(
        "testcode",
        null,
        [
          { questionId: "q1", selectedAnswer: "A" },
          { questionId: "q2", selectedAnswer: "A" }, // sai
        ],
        new Date(),
        "Học sinh A",
      );

      expect(result.score).toBe(5); // 1/2 = 5/10
      expect(result.correctCount).toBe(1);
      expect(result.totalQuestions).toBe(2);
      expect(result.guestName).toBe("Học sinh A");
    });

    it("generates correct rankings sorted by score desc and duration asc", async () => {
      const now = new Date();
      vi.spyOn(prisma.exam, "findUnique").mockResolvedValueOnce({
        id: "exam1",
        creatorId: "teacher1",
        shareCode: "testcode",
        title: "Thi thử",
        description: null,
        questionCount: 10,
        timeLimitMinutes: 15,
        library: { name: "Lý 12" },
        creator: { name: "Cô Hoa", username: "cohoa" },
        attempts: [
          {
            id: "att-2",
            score: 8,
            correctCount: 8,
            totalQuestions: 10,
            startedAt: new Date(now.getTime() - 600000), // 10 mins
            completedAt: now,
            guestName: "Học sinh 2",
            userId: null,
            user: null,
          },
          {
            id: "att-1",
            score: 10,
            correctCount: 10,
            totalQuestions: 10,
            startedAt: new Date(now.getTime() - 300000), // 5 mins
            completedAt: now,
            guestName: "Học sinh 1",
            userId: null,
            user: null,
          },
        ],
      } as never);

      const rankingData = await getExamRanking("testcode");
      expect(rankingData.stats.totalAttempts).toBe(2);
      expect(rankingData.stats.highestScore).toBe(10);
      expect(rankingData.stats.averageScore).toBe(9);
      expect(rankingData.rankings[0].rank).toBe(1);
      expect(rankingData.rankings[0].participantName).toBe("Học sinh 1");
      expect(rankingData.rankings[0].score).toBe(10);
      expect(rankingData.rankings[1].rank).toBe(2);
      expect(rankingData.rankings[1].participantName).toBe("Học sinh 2");
    });

    it("excludes INVALID attempts from rankings and populates unrankedAttempts", async () => {
      const now = new Date();
      vi.spyOn(prisma.exam, "findUnique").mockResolvedValueOnce({
        id: "exam1",
        shareCode: "proctor-code",
        title: "Thi trực tuyến",
        description: null,
        questionCount: 5,
        timeLimitMinutes: 15,
        isActive: true,
        enableTabMonitoring: true,
        maxTabSwitches: 3,
        creatorId: "teacher1",
        library: { name: "Toán 12" },
        creator: { name: "Thầy Hùng", username: "thayhung" },
        attempts: [
          {
            id: "att-valid",
            score: 9,
            originalScore: 9,
            penaltyPoints: 0,
            correctCount: 4,
            totalQuestions: 5,
            startedAt: new Date(now.getTime() - 300000),
            completedAt: now,
            guestName: "Học sinh ngoan",
            userId: null,
            user: null,
            tabSwitchCount: 0,
            reviewStatus: "VALID",
            reviewNote: null,
          },
          {
            id: "att-disqualified",
            score: 0,
            originalScore: 10,
            penaltyPoints: 0,
            correctCount: 5,
            totalQuestions: 5,
            startedAt: new Date(now.getTime() - 200000),
            completedAt: now,
            guestName: "Học sinh gian lận",
            userId: null,
            user: null,
            tabSwitchCount: 7,
            reviewStatus: "INVALID",
            reviewNote: "Chuyển tab quá số lần quy định",
          },
        ],
      } as never);

      const rankingData = await getExamRanking("proctor-code");
      expect(rankingData.stats.totalAttempts).toBe(1);
      expect(rankingData.stats.highestScore).toBe(9);
      expect(rankingData.rankings.length).toBe(1);
      expect(rankingData.rankings[0].participantName).toBe("Học sinh ngoan");
      expect(rankingData.unrankedAttempts?.length).toBe(1);
      expect(rankingData.unrankedAttempts?.[0].participantName).toBe(
        "Học sinh gian lận",
      );
      expect(rankingData.unrankedAttempts?.[0].reviewStatus).toBe("INVALID");
    });
  });

  describe("reviewExamAttempt", () => {
    it("allows teacher creator to penalize points on an attempt", async () => {
      const mockAttempt = {
        id: "att-123",
        originalScore: 8.5,
        score: 8.5,
        examId: "exam-1",
        exam: {
          id: "exam-1",
          creatorId: "teacher-1",
        },
        library: { userId: "teacher-1" },
      };

      vi.spyOn(prisma.attempt, "findUnique").mockResolvedValueOnce(
        mockAttempt as never,
      );

      vi.spyOn(prisma.user, "findUnique").mockResolvedValueOnce({
        id: "teacher-1",
        role: "TEACHER",
      } as never);

      const updatedAttempt = {
        ...mockAttempt,
        score: 6.5,
        penaltyPoints: 2.0,
        reviewStatus: "PENALIZED",
        reviewNote: "Rời màn hình 2 lần",
        reviewedBy: "teacher-1",
        reviewedAt: new Date(),
      };

      vi.spyOn(prisma.attempt, "update").mockResolvedValueOnce(
        updatedAttempt as never,
      );

      const result = await reviewExamAttempt("att-123", "teacher-1", {
        reviewStatus: "PENALIZED",
        penaltyPoints: 2.0,
        reviewNote: "Rời màn hình 2 lần",
      });

      expect(result.score).toBe(6.5);
      expect(result.penaltyPoints).toBe(2.0);
      expect(result.reviewStatus).toBe("PENALIZED");
    });

    it("throws ForbiddenError if reviewer is not exam creator or admin", async () => {
      const mockAttempt = {
        id: "att-123",
        examId: "exam-1",
        exam: {
          id: "exam-1",
          creatorId: "teacher-1",
        },
        library: { userId: "teacher-1" },
      };

      vi.spyOn(prisma.attempt, "findUnique").mockResolvedValueOnce(
        mockAttempt as never,
      );

      vi.spyOn(prisma.user, "findUnique").mockResolvedValueOnce({
        id: "stranger-1",
        role: "STUDENT",
      } as never);

      await expect(
        reviewExamAttempt("att-123", "stranger-1", {
          reviewStatus: "INVALID",
        }),
      ).rejects.toThrow(ForbiddenError);
    });
  });

  describe("getExamsByUser", () => {
    it("returns list of exams created by the user across all libraries", async () => {
      const mockExams = [
        {
          id: "exam-1",
          libraryId: "lib-1",
          creatorId: "user-1",
          title: "Thi Giữa Kỳ",
          questionCount: 15,
          timeLimitMinutes: 30,
          shareCode: "code123",
          library: { id: "lib-1", name: "Toán 12", topic: "Hình học" },
          _count: { attempts: 5 },
        },
      ];

      vi.spyOn(prisma.exam, "findMany").mockResolvedValueOnce(
        mockExams as never,
      );

      const result = await getExamsByUser("user-1");
      expect(result).toEqual(mockExams);
      expect(prisma.exam.findMany).toHaveBeenCalledWith({
        where: { creatorId: "user-1" },
        orderBy: { createdAt: "desc" },
        include: {
          library: {
            select: { id: true, name: true, topic: true },
          },
          _count: {
            select: { attempts: true },
          },
        },
      });
    });

    it("submitExamAttempt grades FILL_IN_BLANK and DRAG_AND_DROP and rejects invalid chip IDs", async () => {
      vi.spyOn(prisma.exam, "findUnique").mockResolvedValueOnce({
        id: "exam-tsa",
        shareCode: "tsacode",
        libraryId: "lib1",
        questionIds: ["q-fill", "q-drag"],
        isActive: true,
        library: { id: "lib1" },
      } as never);

      vi.spyOn(prisma.question, "findMany").mockResolvedValueOnce([
        {
          id: "q-fill",
          type: "FILL_IN_BLANK",
          options: [],
          correctAnswer: '{"1":"5","2":"6"}',
          points: 1,
        },
        {
          id: "q-drag",
          type: "DRAG_AND_DROP",
          options: [
            { id: "1", text: "X" },
            { id: "2", text: "Y" },
          ],
          correctAnswer: '{"1":"1","2":"2"}',
          points: 1,
        },
      ] as never);

      vi.spyOn(prisma, "$transaction").mockImplementation(
        async (cb: unknown) => {
          const mockTx = {
            attempt: {
              create: vi.fn().mockResolvedValue({
                id: "att-tsa",
                guestName: "Thí sinh TSA",
              }),
            },
            attemptAnswer: {
              createMany: vi.fn().mockResolvedValue({ count: 2 }),
            },
          };
          return (cb as (tx: unknown) => unknown)(mockTx);
        },
      );

      const res = await submitExamAttempt(
        "tsacode",
        null,
        [
          { questionId: "q-fill", selectedAnswer: '{"1":"5","2":"0"}' }, // 0.5/1
          { questionId: "q-drag", selectedAnswer: '{"1":"1","2":"2"}' }, // 1/1
        ],
        new Date(),
        "Thí sinh TSA",
      );
      expect(res.score).toBe(7.5);
      expect(res.correctCount).toBe(1);

      vi.spyOn(prisma.exam, "findUnique").mockResolvedValueOnce({
        id: "exam-tsa",
        shareCode: "tsacode",
        libraryId: "lib1",
        questionIds: ["q-drag"],
        isActive: true,
        library: { id: "lib1" },
      } as never);

      vi.spyOn(prisma.question, "findMany").mockResolvedValueOnce([
        {
          id: "q-drag",
          type: "DRAG_AND_DROP",
          options: [{ id: "1", text: "X" }],
          correctAnswer: '{"1":"1"}',
          points: 1,
        },
      ] as never);

      await expect(
        submitExamAttempt(
          "tsacode",
          null,
          [{ questionId: "q-drag", selectedAnswer: '{"1":"unknown"}' }],
          new Date(),
          "Thí sinh TSA",
        ),
      ).rejects.toThrow("Đáp án kéo thả không hợp lệ.");
    });
  });
});
