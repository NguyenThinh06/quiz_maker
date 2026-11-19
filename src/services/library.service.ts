import { prisma } from "@/lib/db/prisma";
import type {
  CreateLibraryInput,
  UpdateLibraryInput,
  LibraryQueryInput,
} from "@/lib/validations/library";

export class NotFoundError extends Error {
  constructor(message = "Không tìm thấy thư viện") {
    super(message);
    this.name = "NotFoundError";
  }
}

export class ForbiddenError extends Error {
  constructor(message = "Bạn không có quyền thao tác trên thư viện này") {
    super(message);
    this.name = "ForbiddenError";
  }
}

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

export async function getLibraryById(id: string, userId: string) {
  const library = await prisma.library.findUnique({
    where: { id },
    include: {
      _count: {
        select: { questions: true },
      },
    },
  });

  if (!library) {
    throw new NotFoundError();
  }

  if (library.userId !== userId) {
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
    },
    include: {
      _count: {
        select: { questions: true },
      },
    },
  });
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
    },
    include: {
      _count: {
        select: { questions: true },
      },
    },
  });
}

export async function deleteLibrary(id: string, userId: string) {
  // Ensure library exists and user is owner
  await getLibraryById(id, userId);

  return prisma.library.delete({
    where: { id },
  });
}
