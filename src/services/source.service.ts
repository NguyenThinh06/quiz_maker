import { prisma, SourceStatus } from "@/lib/db/prisma";
import { getLibraryById } from "@/services/library.service";
import { readQuestionsFromFile, readStoredQuestions } from "@/lib/import/files";
import {
  ImportValidationError,
  serializeQuestions,
} from "@/lib/import/questions";
import {
  uploadSourceInputSchema,
  type UploadSourceInput,
} from "@/lib/validations/source";
import { NotFoundError, ForbiddenError } from "@/services/library.service";

export interface CreateSourceOptions extends UploadSourceInput {
  buffer: Buffer | Uint8Array;
}

export async function uploadAndCreateSource(
  userId: string,
  options: CreateSourceOptions,
) {
  const { fileName, fileSize, mimeType, libraryId, buffer } = options;

  // Validate metadata
  uploadSourceInputSchema.parse({
    fileName,
    fileSize,
    mimeType,
    libraryId,
  });

  // Verify library ownership if specified
  if (libraryId) {
    await getLibraryById(libraryId, userId);
  }

  const bytes = Buffer.from(buffer);
  if (bytes.length !== fileSize) {
    throw new ImportValidationError("Kích thước nội dung không khớp với tệp.");
  }
  const questions = readQuestionsFromFile(bytes, mimeType);

  // Create database record
  return prisma.source.create({
    omit: { fileKey: true },
    data: {
      userId,
      libraryId: libraryId || null,
      fileName,
      // Legacy required column retained for a migration-free rollout.
      fileKey: "",
      fileSize,
      mimeType,
      rawText: serializeQuestions(questions),
      status: SourceStatus.COMPLETED,
    },
  });
}

export async function getSourcesByUser(userId: string) {
  return prisma.source.findMany({
    omit: { fileKey: true, rawText: true },
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      library: {
        select: { id: true, name: true },
      },
    },
  });
}

export async function getSourceById(sourceId: string, userId: string) {
  const source = await prisma.source.findUnique({
    omit: { fileKey: true },
    where: { id: sourceId },
    include: {
      library: {
        select: { id: true, name: true },
      },
    },
  });

  if (!source) {
    throw new NotFoundError("Không tìm thấy tài liệu");
  }

  if (source.userId !== userId) {
    throw new ForbiddenError("Bạn không có quyền truy cập tài liệu này");
  }

  if (source.status === SourceStatus.COMPLETED && source.rawText?.trim()) {
    try {
      return {
        ...source,
        rawText: serializeQuestions(readStoredQuestions(source.rawText)),
      };
    } catch (error) {
      if (!(error instanceof ImportValidationError)) throw error;
      return {
        ...source,
        errorMessage:
          "Nội dung cũ chưa đúng định dạng. Vui lòng chỉnh sửa JSON theo mẫu hoặc nhập lại tệp.",
      };
    }
  }
  return source;
}

export async function deleteSource(sourceId: string, userId: string) {
  await getSourceById(sourceId, userId);

  // Delete DB record
  return prisma.source.delete({
    where: { id: sourceId },
  });
}

export async function deleteSources(
  sourceIds: string[],
  userId: string,
): Promise<{ count: number }> {
  const result = await prisma.source.deleteMany({
    where: {
      id: { in: sourceIds },
      userId,
    },
  });

  return { count: result.count };
}
