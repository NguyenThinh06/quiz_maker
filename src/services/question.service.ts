import { prisma } from "@/lib/db/prisma";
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

export async function updateQuestion(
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

  return prisma.question.update({
    where: { id: questionId },
    data: {
      ...valid,
      imageUrl: newImageUrl,
    },
  });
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
