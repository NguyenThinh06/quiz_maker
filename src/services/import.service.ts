import { prisma, SourceStatus, type Source } from "@/lib/db/prisma";
import {
  readQuestionsFromText,
  ImportValidationError,
  MAX_IMPORT_QUESTIONS,
  serializeQuestions,
} from "@/lib/import/questions";
import { getLibraryById, ForbiddenError } from "./library.service";
import { getSourceById } from "./source.service";
import { readStoredQuestions } from "@/lib/import/files";

type ImportSource = Pick<Source, "id" | "fileName" | "status" | "rawText">;

function questionsFromSources(sources: ImportSource[]) {
  const questions = sources.flatMap((source) => {
    if (source.status !== SourceStatus.COMPLETED || !source.rawText?.trim()) {
      throw new ImportValidationError(
        `${source.fileName}: Tài liệu chưa có nội dung hợp lệ. Vui lòng nhập lại tệp.`,
      );
    }
    try {
      return readStoredQuestions(source.rawText);
    } catch (error) {
      if (error instanceof ImportValidationError) {
        throw new ImportValidationError(`${source.fileName}: ${error.message}`);
      }
      throw error;
    }
  });
  if (questions.length > MAX_IMPORT_QUESTIONS) {
    throw new ImportValidationError(
      `Mỗi lần nhập tối đa ${MAX_IMPORT_QUESTIONS} câu hỏi.`,
    );
  }
  return questions;
}

async function ownedSources(sourceIds: string[], userId: string) {
  const ids = [...new Set(sourceIds)];
  if (!ids.length)
    throw new ImportValidationError("Vui lòng chọn ít nhất một tài liệu.");
  const sources = await prisma.source.findMany({
    where: { id: { in: ids }, userId },
  });
  if (sources.length !== ids.length) {
    throw new ForbiddenError(
      "Một số tài liệu không tồn tại hoặc không thuộc quyền sở hữu của bạn.",
    );
  }
  return ids.map((id) => sources.find((source) => source.id === id)!);
}

export async function updateSourceText(
  sourceId: string,
  userId: string,
  rawText: string,
) {
  await getSourceById(sourceId, userId);
  const questions = readQuestionsFromText(rawText);
  return prisma.source.update({
    where: { id: sourceId, userId },
    omit: { fileKey: true },
    data: {
      rawText: serializeQuestions(questions),
      status: SourceStatus.COMPLETED,
      errorMessage: null,
    },
  });
}

export async function createLibraryFromSource(
  sourceId: string,
  userId: string,
  name: string,
  topic?: string,
  customText?: string,
) {
  const source = await getSourceById(sourceId, userId);
  const questions =
    customText === undefined
      ? questionsFromSources([source])
      : readQuestionsFromText(customText);
  return createLibraryWithQuestions(
    [source],
    questions,
    userId,
    name,
    topic,
    false,
  );
}

export async function createLibraryFromMultipleSources(
  sourceIds: string[],
  userId: string,
  name: string,
  topic?: string,
  isPublic = false,
) {
  const sources = await ownedSources(sourceIds, userId);
  return createLibraryWithQuestions(
    sources,
    questionsFromSources(sources),
    userId,
    name,
    topic,
    isPublic,
  );
}

async function createLibraryWithQuestions(
  sources: ImportSource[],
  questions: ReturnType<typeof readQuestionsFromText>,
  userId: string,
  name: string,
  topic: string | undefined,
  isPublic: boolean,
) {
  return prisma.$transaction(
    async (tx) => {
      const library = await tx.library.create({
        data: {
          userId,
          name,
          topic,
          isPublic,
          description: `Thư viện từ tài liệu: ${sources.map((source) => source.fileName).join(", ")}`,
        },
      });
      await tx.question.createMany({
        data: questions.map((question, orderIndex) => ({
          ...question,
          points: question.points ?? 1.0,
          explanation: question.explanation ?? null,
          libraryId: library.id,
          orderIndex,
        })),
      });
      await tx.source.updateMany({
        where: { id: { in: sources.map((source) => source.id) }, userId },
        data: { libraryId: library.id },
      });
      return library;
    },
    { timeout: 30000, maxWait: 10000 },
  );
}

export async function importSourcesIntoLibrary(
  libraryId: string,
  sourceIds: string[],
  userId: string,
) {
  const library = await getLibraryById(libraryId, userId);
  if (library.userId !== userId)
    throw new ForbiddenError("Không có quyền chỉnh sửa thư viện này.");
  const sources = await ownedSources(sourceIds, userId);
  const questions = questionsFromSources(sources);
  return prisma.$transaction(
    async (tx) => {
      const last = await tx.question.aggregate({
        where: { libraryId },
        _max: { orderIndex: true },
      });
      const start = (last._max.orderIndex ?? -1) + 1;
      await tx.question.createMany({
        data: questions.map((question, index) => ({
          ...question,
          points: question.points ?? 1.0,
          explanation: question.explanation ?? null,
          libraryId,
          orderIndex: start + index,
        })),
      });
      await tx.source.updateMany({
        where: { id: { in: sources.map((source) => source.id) }, userId },
        data: { libraryId },
      });
      return { libraryId, addedQuestionsCount: questions.length };
    },
    { timeout: 30000, maxWait: 10000 },
  );
}
