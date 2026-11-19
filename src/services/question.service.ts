import { prisma } from "@/lib/db/prisma";
import {
  getLibraryById,
  NotFoundError,
  ForbiddenError,
} from "@/services/library.service";
import type {
  CreateQuestionInput,
  UpdateQuestionInput,
} from "@/lib/validations/question";

export { NotFoundError, ForbiddenError };

export async function getQuestionsByLibrary(libraryId: string, userId: string) {
  // First ensure the user owns the library
  await getLibraryById(libraryId, userId);

  return prisma.question.findMany({
    where: { libraryId },
    orderBy: { orderIndex: "asc" },
  });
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

  let orderIndex = data.orderIndex;
  if (!orderIndex) {
    const count = await prisma.question.count({ where: { libraryId } });
    orderIndex = count + 1;
  }

  return prisma.question.create({
    data: {
      libraryId,
      text: data.text,
      type: data.type,
      options: data.options,
      correctAnswer: data.correctAnswer,
      explanation: data.explanation || null,
      orderIndex,
    },
  });
}

export async function updateQuestion(
  questionId: string,
  userId: string,
  data: UpdateQuestionInput,
) {
  // Verify question exists and user owns its library
  await getQuestionById(questionId, userId);

  return prisma.question.update({
    where: { id: questionId },
    data: {
      ...(data.text !== undefined ? { text: data.text } : {}),
      ...(data.type !== undefined ? { type: data.type } : {}),
      ...(data.options !== undefined ? { options: data.options } : {}),
      ...(data.correctAnswer !== undefined
        ? { correctAnswer: data.correctAnswer }
        : {}),
      ...(data.explanation !== undefined
        ? { explanation: data.explanation }
        : {}),
      ...(data.orderIndex !== undefined ? { orderIndex: data.orderIndex } : {}),
    },
  });
}

export async function deleteQuestion(questionId: string, userId: string) {
  // Verify question exists and user owns its library
  await getQuestionById(questionId, userId);

  return prisma.question.delete({
    where: { id: questionId },
  });
}
