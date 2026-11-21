import { NotFoundError, ForbiddenError, BadRequestError } from "@/lib/errors";
export { NotFoundError, ForbiddenError };
import { prisma, Role } from "@/lib/db/prisma";
import {
  listR2Objects,
  parseR2KeyFromUrl,
  deleteImagesFromR2,
} from "@/lib/storage/r2";

export async function ensureAdmin(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, isBlocked: true },
  });

  if (!user || user.role !== Role.ADMIN) {
    throw new ForbiddenError(
      "Bạn không có quyền truy cập khu vực Quản trị viên.",
    );
  }
  if (user.isBlocked) {
    throw new ForbiddenError("Tài khoản của bạn đã bị khóa.");
  }

  return user;
}

export async function listAllUsers(adminUserId: string) {
  await ensureAdmin(adminUserId);

  return prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      isBlocked: true,
      createdAt: true,
      _count: {
        select: {
          libraries: true,
          attempts: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function setUserBlockStatus(
  adminUserId: string,
  targetUserId: string,
  isBlocked: boolean,
) {
  await ensureAdmin(adminUserId);

  if (adminUserId === targetUserId && isBlocked) {
    throw new BadRequestError(
      "Không thể tự khóa tài khoản quản trị viên của chính mình.",
    );
  }

  const target = await prisma.user.findUnique({
    where: { id: targetUserId },
  });

  if (!target) {
    throw new NotFoundError("Người dùng không tồn tại.");
  }

  return prisma.user.update({
    where: { id: targetUserId },
    data: { isBlocked },
  });
}

export async function updateUserRole(
  adminUserId: string,
  targetUserId: string,
  role: Role,
) {
  await ensureAdmin(adminUserId);

  if (adminUserId === targetUserId && role !== Role.ADMIN) {
    throw new BadRequestError(
      "Không thể tự hạ quyền quản trị viên của chính mình.",
    );
  }

  const target = await prisma.user.findUnique({
    where: { id: targetUserId },
  });

  if (!target) {
    throw new NotFoundError("Người dùng không tồn tại.");
  }

  return prisma.user.update({
    where: { id: targetUserId },
    data: { role },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isBlocked: true,
    },
  });
}

/**
 * Scans Cloudflare R2 and deletes images that are not referenced in any question
 * and are older than 2 hours.
 */
export async function cleanupOrphanedImages(adminUserId: string) {
  await ensureAdmin(adminUserId);

  // 1. Get all objects in R2 under questions/
  const r2Objects = await listR2Objects("questions/");

  if (r2Objects.length === 0) {
    return {
      scannedCount: 0,
      orphanedCount: 0,
      deletedCount: 0,
      freedBytes: 0,
    };
  }

  // 2. Query all image URLs currently in use in questions table
  const questions = await prisma.question.findMany({
    where: { imageUrl: { not: null } },
    select: { imageUrl: true },
  });

  const activeKeys = new Set(
    questions
      .map((q) => parseR2KeyFromUrl(q.imageUrl || ""))
      .filter((k): k is string => Boolean(k)),
  );

  // 3. Find files on R2 that are not in activeKeys and older than 2 hours
  const twoHoursAgo = Date.now() - 2 * 60 * 60 * 1000;
  const orphanedObjects = r2Objects.filter((obj) => {
    if (activeKeys.has(obj.key)) return false;
    const modifiedTime = obj.lastModified ? obj.lastModified.getTime() : 0;
    return modifiedTime < twoHoursAgo;
  });

  const orphanedKeys = orphanedObjects.map((o) => o.key);
  const freedBytes = orphanedObjects.reduce(
    (acc, cur) => acc + (cur.size || 0),
    0,
  );

  // 4. Bulk delete orphaned objects from Cloudflare R2
  const deletedCount = await deleteImagesFromR2(orphanedKeys);

  return {
    scannedCount: r2Objects.length,
    orphanedCount: orphanedKeys.length,
    deletedCount,
    freedBytes,
  };
}
