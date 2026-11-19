import { prisma, Role } from "@/lib/db/prisma";

export class ForbiddenError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ForbiddenError";
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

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
    throw new Error(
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
    throw new Error("Không thể tự hạ quyền quản trị viên của chính mình.");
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
