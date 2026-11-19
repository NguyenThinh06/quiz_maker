import { prisma, SourceStatus } from "@/lib/db/prisma";
import { uploadToStorage, deleteFromStorage } from "@/lib/storage/s3";
import { getLibraryById } from "@/services/library.service";
import * as XLSX from "xlsx";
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

  const isExcel =
    mimeType ===
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
    mimeType === "application/vnd.ms-excel" ||
    fileName.toLowerCase().endsWith(".xlsx") ||
    fileName.toLowerCase().endsWith(".xls");

  const isTextBased =
    mimeType === "application/json" ||
    mimeType === "text/csv" ||
    mimeType === "text/plain" ||
    mimeType === "text/markdown";

  let rawText: string | null = null;
  let status: SourceStatus = SourceStatus.PENDING;

  if (isExcel) {
    try {
      const workbook = XLSX.read(buffer, { type: "buffer" });
      const sheetsCsv: string[] = [];
      for (const sheetName of workbook.SheetNames) {
        const sheet = workbook.Sheets[sheetName];
        if (sheet) {
          const csv = XLSX.utils.sheet_to_csv(sheet).trim();
          if (csv) {
            sheetsCsv.push(csv);
          }
        }
      }
      rawText = sheetsCsv.join("\n\n");
      status = SourceStatus.COMPLETED;
    } catch (err) {
      console.warn("Could not parse excel file with XLSX:", err);
      rawText = null;
      status = SourceStatus.FAILED;
    }
  } else if (isTextBased) {
    rawText = buffer.toString("utf-8");
    status = SourceStatus.COMPLETED;
  }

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

export async function deleteSources(
  sourceIds: string[],
  userId: string,
): Promise<{ count: number }> {
  const sources = await prisma.source.findMany({
    where: {
      id: { in: sourceIds },
      userId,
    },
    select: { id: true, fileKey: true },
  });

  for (const source of sources) {
    try {
      await deleteFromStorage(source.fileKey);
    } catch (err) {
      console.warn(`Failed to delete S3 file ${source.fileKey}:`, err);
    }
  }

  const result = await prisma.source.deleteMany({
    where: {
      id: { in: sourceIds },
      userId,
    },
  });

  return { count: result.count };
}
