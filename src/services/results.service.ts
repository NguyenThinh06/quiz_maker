import { NotFoundError, ForbiddenError } from "@/lib/errors";
export { NotFoundError, ForbiddenError };
import { prisma } from "@/lib/db/prisma";

export interface AttemptDetailAnswer {
  questionId: string;
  questionText: string;
  questionType: string;
  options: Array<{ id: string; text: string }>;
  selectedAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  explanation: string | null;
}

export interface AttemptDetailResult {
  id: string;
  libraryId: string;
  libraryName: string;
  libraryTopic: string | null;
  score: number;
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
  // If attempt has userId: only that user or library owner can view
  // If attempt has NO userId (guest attempt): anyone with the link can view
  if (attempt.userId) {
    if (!userId || attempt.userId !== userId) {
      if (attempt.library.userId !== userId) {
        throw new ForbiddenError("Bạn không có quyền xem kết quả này.");
      }
    }
  }
  if (
    !attempt.userId &&
    !attempt.library.isPublic &&
    attempt.library.userId !== userId
  ) {
    throw new ForbiddenError(
      "Đề thi đã chuyển sang riêng tư. Bạn không có quyền xem kết quả này.",
    );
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

  const answers: AttemptDetailAnswer[] = attempt.answers.map((a) => ({
    questionId: a.questionId,
    questionText: a.question.text,
    questionType: a.question.type,
    options: a.question.options as Array<{ id: string; text: string }>,
    selectedAnswer: a.selectedAnswer,
    correctAnswer: a.question.correctAnswer,
    isCorrect: a.isCorrect,
    explanation: a.question.explanation,
  }));

  return {
    id: attempt.id,
    libraryId: attempt.libraryId,
    libraryName: attempt.library.name,
    libraryTopic: attempt.library.topic,
    score: attempt.score,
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
    where: { userId },
    include: {
      library: {
        select: {
          id: true,
          name: true,
          topic: true,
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
