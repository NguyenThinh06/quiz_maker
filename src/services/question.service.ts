import { prisma } from "@/lib/db/prisma";
import {
  applyPenaltyToScore,
  computeScaledScore,
  gradeQuestion,
} from "@/lib/quiz/scoring";
import { deleteImageFromR2 } from "@/lib/storage/r2";
import {
  getLibraryById,
  getLibraryForEditing,
  NotFoundError,
  ForbiddenError,
} from "@/services/library.service";
import type {
  CreateQuestionInput,
  UpdateQuestionInput,
} from "@/lib/validations/question";
import { createQuestionSchema } from "@/lib/validations/question";

export { NotFoundError, ForbiddenError };

export async function getQuestionsByLibrary(libraryId: string, userId: string) {
  const library = await getLibraryForEditing(libraryId, userId);
  return library.questions;
}

export async function getQuestionById(questionId: string, userId: string) {
  const question = await prisma.question.findUnique({
    where: { id: questionId },
    include: {
      library: {
        select: { userId: true },
      },
    },
  });

  if (!question) {
    throw new NotFoundError("Không tìm thấy câu hỏi");
  }

  if (question.library.userId !== userId) {
    throw new ForbiddenError("Bạn không có quyền truy cập câu hỏi này");
  }

  return question;
}

export async function createQuestion(
  libraryId: string,
  userId: string,
  data: CreateQuestionInput,
) {
  // Verify ownership of the target library
  await getLibraryById(libraryId, userId);

  const valid = createQuestionSchema.parse(data);
  let orderIndex = valid.orderIndex;
  if (orderIndex === undefined) {
    const last = await prisma.question.aggregate({
      where: { libraryId },
      _max: { orderIndex: true },
    });
    orderIndex = (last._max.orderIndex ?? -1) + 1;
  }

  return prisma.question.create({
    data: {
      libraryId,
      text: valid.text,
      imageUrl: valid.imageUrl || null,
      type: valid.type,
      options: valid.options,
      correctAnswer: valid.correctAnswer,
      points: valid.points ?? 1.0,
      explanation: valid.explanation || null,
      orderIndex,
    },
  });
}

function hasGradingChanges(
  current: {
    correctAnswer: string;
    type: string;
    points?: number | null;
    options: unknown;
  },
  next: {
    correctAnswer: string;
    type: string;
    points?: number | null;
    options: unknown;
  },
): boolean {
  return (
    current.correctAnswer !== next.correctAnswer ||
    current.type !== next.type ||
    Number(current.points ?? 1.0) !== Number(next.points ?? 1.0) ||
    JSON.stringify(current.options) !== JSON.stringify(next.options)
  );
}

/**
 * Re-grades all existing attempts containing the updated question so student scores
 * and ranking update automatically when the teacher changes the answer key, options,
 * question type, or points.
 */
export async function regradeAttemptsForQuestion(
  questionId: string,
): Promise<number> {
  const affectedAnswers = await prisma.attemptAnswer.findMany({
    where: { questionId },
    select: { attemptId: true },
  });

  if (affectedAnswers.length === 0) {
    return 0;
  }

  const attemptIds = Array.from(
    new Set(affectedAnswers.map((answer) => answer.attemptId)),
  );

  const attempts = await prisma.attempt.findMany({
    where: { id: { in: attemptIds } },
    include: {
      answers: {
        include: {
          question: true,
        },
      },
    },
  });

  if (attempts.length === 0) {
    return 0;
  }

  await prisma.$transaction(
    async (tx) => {
      for (const attempt of attempts) {
        let correctCount = 0;
        let totalEarnedPoints = 0;
        let totalMaxPoints = 0;

        for (const ans of attempt.answers) {
          const q = ans.question;
          const qPoints = Number(q.points ?? 1.0) > 0 ? Number(q.points) : 1.0;
          totalMaxPoints += qPoints;
          const optionsCount = Array.isArray(q.options) ? q.options.length : 0;

          const grade = gradeQuestion(
            q.type,
            q.correctAnswer,
            ans.selectedAnswer,
            qPoints,
            optionsCount,
          );
          totalEarnedPoints += grade.earnedPoints;

          if (grade.isCorrect) {
            correctCount++;
          }

          if (
            ans.questionId === questionId &&
            (ans.isCorrect !== grade.isCorrect ||
              Number(ans.earnedPoints ?? 0) !== grade.earnedPoints)
          ) {
            await tx.attemptAnswer.update({
              where: { id: ans.id },
              data: {
                isCorrect: grade.isCorrect,
                earnedPoints: grade.earnedPoints,
              },
            });
          }
        }

        const newOriginalScore = computeScaledScore(
          totalEarnedPoints,
          totalMaxPoints,
        );
        const newScore = applyPenaltyToScore(
          newOriginalScore,
          attempt.reviewStatus,
          attempt.penaltyPoints,
        );

        await tx.attempt.update({
          where: { id: attempt.id },
          data: {
            score: newScore,
            originalScore: newOriginalScore,
            correctCount,
          },
        });
      }
    },
    { timeout: 15000, maxWait: 5000 },
  );

  return attempts.length;
}

export async function updateQuestionAndRegrade(
  questionId: string,
  userId: string,
  data: UpdateQuestionInput,
) {
  // Verify question exists and user owns its library
  const current = await getQuestionById(questionId, userId);
  const valid = createQuestionSchema.parse({ ...current, ...data });
  const newImageUrl = valid.imageUrl || null;

  // Clean up old image if replaced or removed
  if (current.imageUrl && current.imageUrl !== newImageUrl) {
    void deleteImageFromR2(current.imageUrl);
  }

  const updated = await prisma.question.update({
    where: { id: questionId },
    data: {
      ...valid,
      imageUrl: newImageUrl,
    },
  });

  const regradedAttemptsCount = hasGradingChanges(current, valid)
    ? await regradeAttemptsForQuestion(questionId)
    : 0;

  return { question: updated, regradedAttemptsCount };
}

export async function updateQuestion(
  questionId: string,
  userId: string,
  data: UpdateQuestionInput,
) {
  const { question } = await updateQuestionAndRegrade(questionId, userId, data);
  return question;
}

export async function deleteQuestion(questionId: string, userId: string) {
  // Verify question exists and user owns its library
  const current = await getQuestionById(questionId, userId);

  const deleted = await prisma.question.delete({
    where: { id: questionId },
  });

  if (current.imageUrl) {
    void deleteImageFromR2(current.imageUrl);
  }

  return deleted;
}
