import { NotFoundError, ForbiddenError, BadRequestError } from "@/lib/errors";
export { NotFoundError, ForbiddenError };
import { prisma } from "@/lib/db/prisma";

export interface QuizQuestionSafe {
  id: string;
  text: string;
  type: string;
  options: Array<{ id: string; text: string }>;
  orderIndex: number;
}

export interface QuizForTaking {
  library: {
    id: string;
    name: string;
    topic: string | null;
    description: string | null;
    isPublic: boolean;
  };
  questions: QuizQuestionSafe[];
}

/**
 * Loads a quiz for taking. Does not leak correct answers or explanations.
 */
export async function getQuizForTaking(
  libraryId: string,
  userId?: string,
): Promise<QuizForTaking> {
  const library = await prisma.library.findUnique({
    where: { id: libraryId },
    include: {
      questions: {
        orderBy: { orderIndex: "asc" },
      },
    },
  });

  if (!library) {
    throw new NotFoundError("Thư viện câu hỏi không tồn tại.");
  }

  // Access check: allow if public or if user is owner
  if (!library.isPublic && library.userId !== userId) {
    throw new ForbiddenError(
      userId
        ? "Đề thi này đang ở chế độ riêng tư."
        : "Vui lòng đăng nhập để làm đề thi riêng tư này.",
    );
  }

  const safeQuestions: QuizQuestionSafe[] = library.questions.map((q) => ({
    id: q.id,
    text: q.text,
    type: q.type,
    options: q.options as Array<{ id: string; text: string }>,
    orderIndex: q.orderIndex,
  }));

  return {
    library: {
      id: library.id,
      name: library.name,
      topic: library.topic,
      description: library.description,
      isPublic: library.isPublic,
    },
    questions: safeQuestions,
  };
}

/**
 * Submits answers for a quiz attempt, computes score, and records attempt answers.
 */
export async function submitQuiz(
  libraryId: string,
  userId: string | null | undefined,
  submissions: Array<{ questionId: string; selectedAnswer: string }>,
  startedAt?: Date,
  guestName?: string,
) {
  const library = await prisma.library.findUnique({
    where: { id: libraryId },
    include: {
      questions: true,
    },
  });

  if (!library) {
    throw new NotFoundError("Thư viện câu hỏi không tồn tại.");
  }

  // Access check: If private, only owner can submit
  if (!library.isPublic && library.userId !== userId) {
    throw new ForbiddenError(
      userId
        ? "Đề thi này đang ở chế độ riêng tư."
        : "Vui lòng đăng nhập để nộp bài thi cho đề thi này.",
    );
  }

  const questions = library.questions;
  const totalQuestions = questions.length;
  if (totalQuestions === 0) {
    throw new BadRequestError("Thư viện này chưa có câu hỏi nào để làm bài.");
  }

  const now = new Date();
  if (startedAt && (!Number.isFinite(startedAt.getTime()) || startedAt > now)) {
    throw new BadRequestError("Thời gian bắt đầu không hợp lệ.");
  }

  const submissionMap = new Map<string, string>();
  for (const s of submissions) {
    const question = questions.find((question) => question.id === s.questionId);
    if (!question || submissionMap.has(s.questionId)) {
      throw new BadRequestError(
        "Bài nộp chứa câu hỏi không hợp lệ hoặc bị trùng.",
      );
    }
    const options = question.options as Array<{ id: string }>;
    if (
      !Array.isArray(options) ||
      !options.some((option) => option.id === s.selectedAnswer)
    ) {
      throw new BadRequestError("Đáp án đã chọn không thuộc câu hỏi.");
    }
    submissionMap.set(s.questionId, s.selectedAnswer);
  }

  let correctCount = 0;
  const answerRecords: Array<{
    questionId: string;
    selectedAnswer: string;
    isCorrect: boolean;
  }> = [];

  for (const q of questions) {
    const userSelected = submissionMap.get(q.id) || "";
    const isCorrect =
      userSelected.trim().toLowerCase() ===
      q.correctAnswer.trim().toLowerCase();

    if (isCorrect) {
      correctCount++;
    }

    answerRecords.push({
      questionId: q.id,
      selectedAnswer: userSelected,
      isCorrect,
    });
  }

  // Calculate score on scale of 10 (rounded to 1 decimal place)
  const score = Math.round((correctCount / totalQuestions) * 10 * 10) / 10;
  const completedAt = new Date();

  const attempt = await prisma.$transaction(async (tx) => {
    const createdAttempt = await tx.attempt.create({
      data: {
        userId: userId || null,
        guestName: !userId ? guestName?.trim() || "Thí sinh tự do" : null,
        libraryId,
        score,
        totalQuestions,
        correctCount,
        startedAt: startedAt || new Date(),
        completedAt,
      },
    });

    for (const record of answerRecords) {
      await tx.attemptAnswer.create({
        data: {
          attemptId: createdAttempt.id,
          questionId: record.questionId,
          selectedAnswer: record.selectedAnswer,
          isCorrect: record.isCorrect,
        },
      });
    }

    return createdAttempt;
  });

  return {
    attemptId: attempt.id,
    score,
    totalQuestions,
    correctCount,
    completedAt,
    guestName: attempt.guestName,
  };
}
