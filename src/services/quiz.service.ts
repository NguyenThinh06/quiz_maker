import { NotFoundError, ForbiddenError, BadRequestError } from "@/lib/errors";
export { NotFoundError, ForbiddenError };
import { prisma } from "@/lib/db/prisma";
import {
  computeScaledScore,
  gradeQuestion,
  parseBlankAnswerMap,
} from "@/lib/quiz/scoring";

export interface QuizQuestionSafe {
  id: string;
  text: string;
  imageUrl?: string | null;
  type: string;
  options: Array<{ id: string; text: string }>;
  points?: number;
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
    imageUrl: q.imageUrl,
    type: q.type,
    options: q.options as Array<{ id: string; text: string }>,
    points: q.points,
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
    if (question.type === "DRAG_AND_DROP" && Array.isArray(options)) {
      const optionIds = new Set(options.map((option) => option.id));
      const answerMap = parseBlankAnswerMap(s.selectedAnswer);
      const invalidChip = Object.values(answerMap).some(
        (val) => val && !optionIds.has(val),
      );
      if (invalidChip) {
        throw new BadRequestError("Đáp án kéo thả không hợp lệ.");
      }
    } else if (
      question.type !== "SHORT_ANSWER" &&
      question.type !== "TRUE_FALSE" &&
      question.type !== "FILL_IN_BLANK" &&
      Array.isArray(options) &&
      options.length > 0 &&
      !options.some((option) => option.id === s.selectedAnswer)
    ) {
      throw new BadRequestError("Đáp án đã chọn không thuộc câu hỏi.");
    }
    submissionMap.set(s.questionId, s.selectedAnswer);
  }

  let correctCount = 0;
  let totalEarnedPoints = 0;
  let totalMaxPoints = 0;
  const answerRecords: Array<{
    questionId: string;
    selectedAnswer: string;
    isCorrect: boolean;
    earnedPoints: number;
  }> = [];

  for (const q of questions) {
    const userSelected = submissionMap.get(q.id) || "";
    const qPoints = q.points ?? 1.0;
    totalMaxPoints += qPoints;
    const optionsCount = Array.isArray(q.options) ? q.options.length : 0;

    const grade = gradeQuestion(
      q.type,
      q.correctAnswer,
      userSelected,
      qPoints,
      optionsCount,
    );
    totalEarnedPoints += grade.earnedPoints;

    if (grade.isCorrect) {
      correctCount++;
    }

    answerRecords.push({
      questionId: q.id,
      selectedAnswer: userSelected,
      isCorrect: grade.isCorrect,
      earnedPoints: grade.earnedPoints,
    });
  }

  // Calculate score on scale of 10 (rounded to 1 decimal place)
  const score = computeScaledScore(totalEarnedPoints, totalMaxPoints);
  const completedAt = new Date();

  const attempt = await prisma.$transaction(
    async (tx) => {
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

      if (answerRecords.length > 0) {
        if (typeof tx.attemptAnswer.createMany === "function") {
          await tx.attemptAnswer.createMany({
            data: answerRecords.map((record) => ({
              attemptId: createdAttempt.id,
              questionId: record.questionId,
              selectedAnswer: record.selectedAnswer,
              isCorrect: record.isCorrect,
              earnedPoints: record.earnedPoints,
            })),
          });
        } else {
          for (const record of answerRecords) {
            await tx.attemptAnswer.create({
              data: {
                attemptId: createdAttempt.id,
                questionId: record.questionId,
                selectedAnswer: record.selectedAnswer,
                isCorrect: record.isCorrect,
                earnedPoints: record.earnedPoints,
              },
            });
          }
        }
      }

      return createdAttempt;
    },
    { timeout: 15000, maxWait: 5000 },
  );

  return {
    attemptId: attempt.id,
    score,
    totalQuestions,
    correctCount,
    completedAt,
    guestName: attempt.guestName,
  };
}
