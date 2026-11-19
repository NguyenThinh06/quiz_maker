import { prisma, SourceStatus } from "@/lib/db/prisma";
import { uploadToStorage, deleteFromStorage } from "@/lib/storage/s3";
import { getLibraryById } from "@/services/library.service";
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

  // Generate safe S3 object key
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const fileKey = `uploads/${userId}/${Date.now()}-${safeName}`;

  // Upload to MinIO/S3
  await uploadToStorage(fileKey, buffer, mimeType);

  const isTextBased =
    mimeType === "application/json" ||
    mimeType === "text/csv" ||
    mimeType === "text/plain" ||
    mimeType === "text/markdown";
  const rawText = isTextBased ? buffer.toString("utf-8") : null;
  const status = isTextBased ? SourceStatus.COMPLETED : SourceStatus.PENDING;

  // Create database record
  return prisma.source.create({
    data: {
      userId,
      libraryId: libraryId || null,
      fileName,
      fileKey,
      fileSize,
      mimeType,
      rawText,
      status,
    },
  });
}

export async function getSourcesByUser(userId: string) {
  return prisma.source.findMany({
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

  return source;
}

export async function deleteSource(sourceId: string, userId: string) {
  const source = await getSourceById(sourceId, userId);

  // Delete from S3 storage
  try {
    await deleteFromStorage(source.fileKey);
  } catch (err) {
    console.warn(`Failed to delete S3 file ${source.fileKey}:`, err);
  }

  // Delete DB record
  return prisma.source.delete({
    where: { id: sourceId },
  });
}
