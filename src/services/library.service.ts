import { NotFoundError, ForbiddenError } from "@/lib/errors";
export { NotFoundError, ForbiddenError };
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

export async function toggleLibraryPublic(
  id: string,
  userId: string,
  isPublic: boolean,
) {
  await getLibraryById(id, userId);

  return prisma.library.update({
    where: { id },
    data: { isPublic },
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

  // Must be public or owned by user to clone
  if (!sourceLibrary.isPublic && sourceLibrary.userId !== targetUserId) {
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
          type: q.type,
          options: q.options as object,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          orderIndex: q.orderIndex,
        })),
      });
    }

    return newLibrary;
  });
}

export async function deleteLibrary(id: string, userId: string) {
  // Ensure library exists and user is owner
  await getLibraryById(id, userId);

  return prisma.library.delete({
    where: { id },
  });
}
