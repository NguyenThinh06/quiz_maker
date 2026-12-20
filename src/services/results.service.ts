import { NotFoundError, ForbiddenError } from "@/lib/errors";
export { NotFoundError, ForbiddenError };
import { prisma } from "@/lib/db/prisma";

export interface AttemptDetailAnswer {
  questionId: string;
  questionText: string;
  questionImageUrl?: string | null;
  questionType: string;
  options: Array<{ id: string; text: string }>;
  selectedAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  points?: number;
  earnedPoints?: number;
  explanation: string | null;
}

export interface AttemptDetailResult {
  id: string;
  libraryId: string;
  libraryName: string;
  libraryTopic: string | null;
  examId?: string | null;
  examTitle?: string | null;
  examShareCode?: string | null;
  showResultsMode?: string;
  allowRetake?: boolean;
  isExamCreator?: boolean;
  score: number;
  originalScore?: number | null;
  penaltyPoints?: number;
  reviewStatus?: string;
  reviewNote?: string | null;
  reviewedAt?: Date | null;
  tabSwitchCount?: number;
  tabSwitchLogs?: Array<{
    at: string;
    durationSeconds: number;
    reason?: string;
  }>;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  percentage: number;
  startedAt: Date;
  completedAt: Date | null;
  durationSeconds: number;
  guestName?: string | null;
  isGuest?: boolean;
  answers: AttemptDetailAnswer[];
}

/**
 * Retrieves the comprehensive results of an attempt including question explanations.
 */
export async function getAttemptDetails(
  attemptId: string,
  userId?: string,
): Promise<AttemptDetailResult> {
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    include: {
      library: true,
      exam: {
        include: {
          creator: {
            select: { id: true, name: true, username: true },
          },
        },
      },
      answers: {
        include: {
          question: true,
        },
        orderBy: {
          question: {
            orderIndex: "asc",
          },
        },
      },
    },
  });

  if (!attempt) {
    throw new NotFoundError("Lượt làm bài không tồn tại.");
  }

  // Access check:
  // Is the viewer the exam creator or the library owner?
  const isExamCreator =
    !!userId &&
    (attempt.exam?.creatorId === userId || attempt.library.userId === userId);
  const isAttemptOwner = !!userId && attempt.userId === userId;

  if (attempt.examId) {
    // Exam attempt:
    // If made by a registered user, only that user, the exam creator, or library owner can view.
    if (attempt.userId && !isAttemptOwner && !isExamCreator) {
      throw new ForbiddenError("Bạn không có quyền xem kết quả này.");
    }
    // Guest exam attempts can be viewed by the guest (who holds the attemptId) and by the exam creator.
  } else {
    // Standard library quiz attempt (legacy flow):
    if (attempt.userId) {
      if (!isAttemptOwner && !isExamCreator) {
        throw new ForbiddenError("Bạn không có quyền xem kết quả này.");
      }
    } else {
      if (!attempt.library.isPublic && !isExamCreator) {
        throw new ForbiddenError(
          "Đề thi đã chuyển sang riêng tư. Bạn không có quyền xem kết quả này.",
        );
      }
    }
  }

  const durationSeconds = attempt.completedAt
    ? Math.max(
        0,
        Math.round(
          (attempt.completedAt.getTime() - attempt.startedAt.getTime()) / 1000,
        ),
      )
    : 0;

  const percentage =
    attempt.totalQuestions > 0
      ? Math.round((attempt.correctCount / attempt.totalQuestions) * 100)
      : 0;

  const isScoreOnly =
    attempt.exam?.showResultsMode === "SCORE_ONLY" && !isExamCreator;

  const answers: AttemptDetailAnswer[] = attempt.answers.map((a) => ({
    questionId: a.questionId,
    questionText: a.question.text,
    questionImageUrl: a.question.imageUrl,
    questionType: a.question.type,
    options: a.question.options as Array<{ id: string; text: string }>,
    selectedAnswer: a.selectedAnswer,
    correctAnswer: isScoreOnly ? "" : a.question.correctAnswer,
    isCorrect: a.isCorrect,
    points: a.question.points,
    earnedPoints: a.earnedPoints ?? 0,
    explanation: isScoreOnly ? null : a.question.explanation,
  }));

  return {
    id: attempt.id,
    libraryId: attempt.libraryId,
    libraryName: attempt.library.name,
    libraryTopic: attempt.library.topic,
    examId: attempt.examId,
    examTitle: attempt.exam?.title ?? null,
    examShareCode: attempt.exam?.shareCode ?? null,
    showResultsMode: attempt.exam?.showResultsMode ?? "FULL",
    allowRetake: attempt.exam
      ? attempt.exam.allowRetake &&
        (attempt.exam.maxAttempts ? attempt.exam.maxAttempts !== 1 : true)
      : true,
    isExamCreator,
    score: attempt.score,
    originalScore: attempt.originalScore,
    penaltyPoints: attempt.penaltyPoints,
    reviewStatus: attempt.reviewStatus,
    reviewNote: attempt.reviewNote,
    reviewedAt: attempt.reviewedAt,
    tabSwitchCount: attempt.tabSwitchCount,
    tabSwitchLogs: Array.isArray(attempt.tabSwitchLogs)
      ? (attempt.tabSwitchLogs as unknown as Array<{
          at: string;
          durationSeconds: number;
          reason?: string;
        }>)
      : [],
    totalQuestions: attempt.totalQuestions,
    correctCount: attempt.correctCount,
    incorrectCount: attempt.totalQuestions - attempt.correctCount,
    percentage,
    startedAt: attempt.startedAt,
    completedAt: attempt.completedAt,
    durationSeconds,
    guestName: attempt.guestName,
    isGuest: !attempt.userId,
    answers,
  };
}

/**
 * Retrieves attempt history for a user.
 */
export async function getUserAttemptHistory(userId: string) {
  return prisma.attempt.findMany({
    omit: { tabSwitchLogs: true },
    where: { userId },
    take: 100,
    include: {
      library: {
        select: {
          id: true,
          name: true,
          topic: true,
        },
      },
      exam: {
        select: {
          id: true,
          shareCode: true,
          allowRetake: true,
          maxAttempts: true,
          isActive: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

/**
 * Deletes a single attempt belonging to the user.
 */
export async function deleteAttempt(attemptId: string, userId: string) {
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    select: { id: true, userId: true },
  });

  if (!attempt) {
    throw new NotFoundError("Lượt làm bài không tồn tại.");
  }

  if (attempt.userId !== userId) {
    throw new ForbiddenError("Bạn không có quyền xóa lượt làm bài này.");
  }

  return prisma.attempt.delete({
    where: { id: attemptId },
  });
}

/**
 * Deletes multiple attempts belonging to the user.
 */
export async function deleteAttempts(
  attemptIds: string[],
  userId: string,
): Promise<{ count: number }> {
  return prisma.attempt.deleteMany({
    where: {
      id: { in: attemptIds },
      userId,
    },
  });
}
