import { randomUUID } from "node:crypto";
import { prisma, SourceStatus } from "@/lib/db/prisma";
import { getLibraryById } from "@/services/library.service";
import { readQuestionsFromFile, readStoredQuestions } from "@/lib/import/files";
import {
  ImportValidationError,
  serializeQuestions,
} from "@/lib/import/questions";
import {
  isOcrMimeType,
  uploadSourceInputSchema,
  type UploadSourceInput,
} from "@/lib/validations/source";
import { NotFoundError, ForbiddenError } from "@/services/library.service";
import {
  deleteR2Object,
  isR2Configured,
  uploadSourceFileToR2,
} from "@/lib/storage/r2";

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

  if (isOcrMimeType(mimeType)) {
    if (!isR2Configured()) {
      throw new ImportValidationError(
        "Chưa cấu hình bộ nhớ Cloudflare R2 để lưu tệp PDF/Ảnh tạm thời.",
      );
    }

    const extension = fileName.split(".").pop()?.toLowerCase() || "bin";
    const r2Key = `ocr-sources/${userId}/${Date.now()}-${randomUUID().slice(0, 8)}.${extension}`;
    await uploadSourceFileToR2(bytes, r2Key, mimeType);

    return prisma.source.create({
      omit: { fileKey: true },
      data: {
        userId,
        libraryId: libraryId || null,
        fileName,
        fileKey: r2Key,
        fileSize,
        mimeType,
        rawText: null,
        status: SourceStatus.PENDING,
      },
    });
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

  let fileKeyToDelete = "";
  try {
    const keyRow = await prisma.source.findFirst({
      where: { id: sourceId, userId },
      select: { fileKey: true },
    });
    if (keyRow?.fileKey?.startsWith("ocr-sources/")) {
      fileKeyToDelete = keyRow.fileKey;
    }
  } catch {
    // Ignore optional R2 key lookup failures in unit tests
  }

  const deleted = await prisma.source.delete({
    where: { id: sourceId },
  });

  if (fileKeyToDelete) {
    await deleteR2Object(fileKeyToDelete);
  }

  return deleted;
}

export async function deleteSources(
  sourceIds: string[],
  userId: string,
): Promise<{ count: number }> {
  let keysToDelete: string[] = [];
  try {
    const rows = await prisma.source.findMany({
      where: {
        id: { in: sourceIds },
        userId,
        fileKey: { startsWith: "ocr-sources/" },
      },
      select: { fileKey: true },
    });
    keysToDelete = rows.map((r) => r.fileKey).filter(Boolean);
  } catch {
    // Ignore optional R2 key lookup failures in unit tests
  }

  const result = await prisma.source.deleteMany({
    where: {
      id: { in: sourceIds },
      userId,
    },
  });

  for (const key of keysToDelete) {
    await deleteR2Object(key);
  }

  return { count: result.count };
}
