import crypto from "crypto";
import { deleteImagesFromR2 } from "@/lib/storage/r2";
import { NotFoundError, ForbiddenError, BadRequestError } from "@/lib/errors";
export { NotFoundError, ForbiddenError, BadRequestError };
import { prisma } from "@/lib/db/prisma";
import type {
  CreateLibraryInput,
  UpdateLibraryInput,
  LibraryQueryInput,
} from "@/lib/validations/library";

export async function getLibraries(userId: string, query?: LibraryQueryInput) {
  const { search, sortBy = "updatedAt", sortOrder = "desc" } = query || {};

  return prisma.library.findMany({
    where: {
      userId,
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { topic: { contains: search, mode: "insensitive" } },
              { description: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      _count: {
        select: { questions: true },
      },
    },
    orderBy: {
      [sortBy]: sortOrder,
    },
  });
}

export async function getLibraryById(
  id: string,
  userId?: string,
  allowPublic = false,
) {
  const library = await prisma.library.findUnique({
    where: { id },
    include: {
      _count: {
        select: { questions: true },
      },
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
        },
      },
    },
  });

  if (!library) {
    throw new NotFoundError();
  }

  if (allowPublic && library.isPublic) {
    return library;
  }

  if (!userId || library.userId !== userId) {
    throw new ForbiddenError();
  }

  return library;
}

export async function createLibrary(userId: string, data: CreateLibraryInput) {
  return prisma.library.create({
    data: {
      userId,
      name: data.name,
      topic: data.topic || null,
      description: data.description || null,
      isPublic: data.isPublic ?? false,
    },
    include: {
      _count: {
        select: { questions: true },
      },
    },
  });
}

export async function getLibraryForEditing(id: string, userId: string) {
  const library = await prisma.library.findUnique({
    where: { id },
    select: {
      id: true,
      userId: true,
      name: true,
      topic: true,
      description: true,
      isPublic: true,
      shareCode: true,
      questions: { orderBy: { orderIndex: "asc" } },
    },
  });
  if (!library) throw new NotFoundError();
  if (library.userId !== userId) throw new ForbiddenError();
  return library;
}

export async function updateLibrary(
  id: string,
  userId: string,
  data: UpdateLibraryInput,
) {
  // Ensure library exists and user is owner
  await getLibraryById(id, userId);

  return prisma.library.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.topic !== undefined ? { topic: data.topic } : {}),
      ...(data.description !== undefined
        ? { description: data.description }
        : {}),
      ...(data.isPublic !== undefined ? { isPublic: data.isPublic } : {}),
    },
    include: {
      _count: {
        select: { questions: true },
      },
    },
  });
}

const CODE_CHARS = "23456789abcdefghjkmnpqrstuvwxyz";

function generateRandomCode(): string {
  let code = "";
  const bytes = crypto.randomBytes(8);
  for (let i = 0; i < 8; i++) {
    code += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  }
  return code;
}

export async function generateLibraryShareCode(): Promise<string> {
  let shareCode = generateRandomCode();
  let codeConflict = await prisma.library.findUnique({ where: { shareCode } });
  while (codeConflict) {
    shareCode = generateRandomCode();
    codeConflict = await prisma.library.findUnique({ where: { shareCode } });
  }
  return shareCode;
}

export async function toggleLibraryPublic(
  id: string,
  userId: string,
  isPublic: boolean,
  shareMode?: "PUBLIC" | "CODE" | "PRIVATE",
) {
  const library = await getLibraryById(id, userId);

  let targetIsPublic = isPublic;
  let targetShareCode = library.shareCode;

  if (shareMode === "CODE") {
    targetIsPublic = false;
    if (!targetShareCode) {
      targetShareCode = await generateLibraryShareCode();
    }
  } else if (shareMode === "PUBLIC") {
    targetIsPublic = true;
    if (!targetShareCode) {
      targetShareCode = await generateLibraryShareCode();
    }
  } else if (shareMode === "PRIVATE") {
    targetIsPublic = false;
    targetShareCode = null;
  } else {
    // Backwards compatibility when shareMode is not explicitly specified
    targetIsPublic = isPublic;
    if (isPublic && !targetShareCode) {
      targetShareCode = await generateLibraryShareCode();
    }
  }

  return prisma.library.update({
    where: { id },
    data: {
      isPublic: targetIsPublic,
      shareCode: targetShareCode,
    },
    include: {
      _count: {
        select: { questions: true },
      },
    },
  });
}

export interface PublicLibraryQuery {
  search?: string;
  topic?: string;
  limit?: number;
  offset?: number;
}

export async function getPublicLibraries(query?: PublicLibraryQuery) {
  const { search, topic, limit = 50, offset = 0 } = query || {};

  const whereCondition = {
    isPublic: true,
    ...(topic && topic !== "ALL"
      ? { topic: { equals: topic, mode: "insensitive" as const } }
      : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" as const } },
            { topic: { contains: search, mode: "insensitive" as const } },
            { description: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.library.findMany({
      where: whereCondition,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
        _count: {
          select: {
            questions: true,
            attempts: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: limit,
      skip: offset,
    }),
    prisma.library.count({
      where: whereCondition,
    }),
  ]);

  return { items, total };
}

export async function cloneLibrary(
  libraryId: string,
  targetUserId: string,
  customName?: string,
  allowBypassPrivate = false,
) {
  const sourceLibrary = await prisma.library.findUnique({
    where: { id: libraryId },
    include: {
      questions: {
        orderBy: { orderIndex: "asc" },
      },
    },
  });

  if (!sourceLibrary) {
    throw new NotFoundError("Thư viện nguồn không tồn tại.");
  }

  // Must be public, owned by user, or authorized via secret share code
  if (
    !allowBypassPrivate &&
    !sourceLibrary.isPublic &&
    sourceLibrary.userId !== targetUserId
  ) {
    throw new ForbiddenError("Bạn không có quyền sao chép bộ đề này.");
  }

  return prisma.$transaction(async (tx) => {
    const newLibrary = await tx.library.create({
      data: {
        userId: targetUserId,
        name: customName || `${sourceLibrary.name} (Bản sao)`,
        topic: sourceLibrary.topic,
        description: sourceLibrary.description
          ? `${sourceLibrary.description} (Được sao chép từ cộng đồng)`
          : "Được sao chép từ cộng đồng",
        isPublic: false,
      },
    });

    if (sourceLibrary.questions.length > 0) {
      await tx.question.createMany({
        data: sourceLibrary.questions.map((q) => ({
          libraryId: newLibrary.id,
          text: q.text,
          imageUrl: q.imageUrl,
          type: q.type,
          options: q.options as object,
          correctAnswer: q.correctAnswer,
          points: q.points ?? 1.0,
          explanation: q.explanation,
          orderIndex: q.orderIndex,
        })),
      });
    }

    return newLibrary;
  });
}

/**
 * Imports/clones a question bank using a code from another library or exam.
 * Accepts:
 * - Exam shareCode (e.g. "abc12345" or "#abc12345")
 * - Exam share URL (e.g. "https://.../exam/abc12345")
 * - Exam id
 * - Library id (e.g. cuid)
 * - Library/Quiz URL (e.g. "https://.../quiz/take/[id]" or "/library/[id]")
 */
export async function importLibraryByCode(
  rawCode: string,
  targetUserId: string,
  customName?: string,
) {
  const cleanCode = rawCode?.trim();
  if (!cleanCode) {
    throw new BadRequestError("Mã kho đề không được để trống.");
  }

  // Extract code if user pasted a URL
  let code = cleanCode;
  const examUrlMatch = cleanCode.match(/\/exam\/([a-zA-Z0-9_-]+)/i);
  const quizUrlMatch = cleanCode.match(
    /\/(?:quiz\/take|library)\/([a-zA-Z0-9_-]+)/i,
  );

  if (examUrlMatch) {
    code = examUrlMatch[1];
  } else if (quizUrlMatch) {
    code = quizUrlMatch[1];
  } else {
    // Strip leading '#' or '@'
    code = cleanCode.replace(/^[#@]+/, "").trim();
  }

  // 1. Check if code matches an Exam by shareCode or ID
  const exam = await prisma.exam.findFirst({
    where: {
      OR: [{ shareCode: { equals: code, mode: "insensitive" } }, { id: code }],
      isActive: true,
    },
    include: {
      library: {
        include: {
          questions: {
            orderBy: { orderIndex: "asc" },
          },
        },
      },
    },
  });

  if (exam) {
    const questionIds = Array.isArray(exam.questionIds)
      ? (exam.questionIds as string[])
      : [];

    let questionsToCopy = exam.library.questions;
    if (questionIds.length > 0) {
      const idSet = new Set(questionIds);
      const filtered = exam.library.questions.filter((q) => idSet.has(q.id));
      if (filtered.length > 0) {
        questionsToCopy = filtered;
      }
    }

    if (questionsToCopy.length === 0) {
      throw new BadRequestError("Kho đề này chưa có câu hỏi nào để sao chép.");
    }

    return prisma.$transaction(async (tx) => {
      const newLibrary = await tx.library.create({
        data: {
          userId: targetUserId,
          name:
            customName?.trim() ||
            `${exam.title} (Nhập từ mã ${exam.shareCode})`,
          topic: exam.library.topic,
          description:
            exam.description?.trim() ||
            `Bộ câu hỏi được sao chép từ bài kiểm tra mã #${exam.shareCode} (${exam.library.name}).`,
          isPublic: false,
        },
      });

      await tx.question.createMany({
        data: questionsToCopy.map((q, idx) => ({
          libraryId: newLibrary.id,
          text: q.text,
          imageUrl: q.imageUrl,
          type: q.type,
          options: q.options as object,
          correctAnswer: q.correctAnswer,
          points: q.points ?? 1.0,
          explanation: q.explanation,
          orderIndex: idx,
        })),
      });

      return newLibrary;
    });
  }

  // 2. Check if code matches a Library by shareCode or ID
  const library = await prisma.library.findFirst({
    where: {
      OR: [{ shareCode: { equals: code, mode: "insensitive" } }, { id: code }],
    },
    include: {
      questions: {
        orderBy: { orderIndex: "asc" },
      },
    },
  });

  if (library) {
    const isMatchedByShareCode =
      Boolean(library.shareCode) &&
      library.shareCode?.toLowerCase() === code.toLowerCase();

    if (
      !isMatchedByShareCode &&
      !library.isPublic &&
      library.userId !== targetUserId
    ) {
      throw new ForbiddenError(
        "Kho đề này được đặt ở chế độ riêng tư và không được phép sao chép.",
      );
    }
    const defaultName = isMatchedByShareCode
      ? `${library.name} (Nhập từ mã ${library.shareCode})`
      : undefined;
    return cloneLibrary(
      library.id,
      targetUserId,
      customName || defaultName,
      isMatchedByShareCode,
    );
  }

  throw new NotFoundError(
    "Không tìm thấy kho đề hoặc bài kiểm tra nào với mã này. Vui lòng kiểm tra lại mã chia sẻ.",
  );
}

export async function deleteLibrary(id: string, userId: string) {
  // Ensure library exists and user is owner
  await getLibraryById(id, userId);

  // Fetch all question image URLs belonging to this library before deleting
  const questions = await prisma.question.findMany({
    where: { libraryId: id },
    select: { imageUrl: true },
  });

  const imageUrls = questions
    .map((q) => q.imageUrl)
    .filter((url): url is string => Boolean(url));

  const deleted = await prisma.library.delete({
    where: { id },
  });

  // Bulk delete all images belonging to this library from Cloudflare R2
  if (imageUrls.length > 0) {
    void deleteImagesFromR2(imageUrls);
  }

  return deleted;
}
