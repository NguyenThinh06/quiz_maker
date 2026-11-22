import { describe, it, expect, vi } from "vitest";
import {
  ensureAdmin,
  setUserBlockStatus,
  updateUserRole,
  cleanupOrphanedImages,
} from "./admin.service";
import { prisma, Role } from "@/lib/db/prisma";
import * as r2Storage from "@/lib/storage/r2";

vi.mock("@/lib/storage/r2", () => ({
  listR2Objects: vi.fn(),
  parseR2KeyFromUrl: vi.fn(
    (url: string) => url?.replace(/^https?:\/\/[^/]+\//, "") || null,
  ),
  deleteImagesFromR2: vi.fn(),
}));

describe("admin.service", () => {
  it("ensureAdmin allows active ADMIN users", async () => {
    vi.spyOn(prisma.user, "findUnique").mockResolvedValueOnce({
      id: "admin-1",
      role: Role.ADMIN,
      isBlocked: false,
    } as never);

    const user = await ensureAdmin("admin-1");
    expect(user.role).toBe(Role.ADMIN);
  });

  it("ensureAdmin throws forbidden for regular USER", async () => {
    vi.spyOn(prisma.user, "findUnique").mockResolvedValueOnce({
      id: "user-1",
      role: Role.USER,
      isBlocked: false,
    } as never);

    await expect(ensureAdmin("user-1")).rejects.toThrow(
      "Bạn không có quyền truy cập khu vực Quản trị viên.",
    );
  });

  it("setUserBlockStatus prevents admin from blocking themselves", async () => {
    vi.spyOn(prisma.user, "findUnique").mockResolvedValueOnce({
      id: "admin-1",
      role: Role.ADMIN,
      isBlocked: false,
    } as never);

    await expect(
      setUserBlockStatus("admin-1", "admin-1", true),
    ).rejects.toThrow(
      "Không thể tự khóa tài khoản quản trị viên của chính mình.",
    );
  });

  it("setUserBlockStatus successfully toggles block for another user", async () => {
    vi.spyOn(prisma.user, "findUnique")
      .mockResolvedValueOnce({
        id: "admin-1",
        role: Role.ADMIN,
        isBlocked: false,
      } as never)
      .mockResolvedValueOnce({
        id: "user-2",
        isBlocked: false,
      } as never);

    vi.spyOn(prisma.user, "update").mockResolvedValueOnce({
      id: "user-2",
      isBlocked: true,
    } as never);

    const updated = await setUserBlockStatus("admin-1", "user-2", true);
    expect(updated.isBlocked).toBe(true);
  });

  it("updateUserRole prevents admin from demoting themselves", async () => {
    vi.spyOn(prisma.user, "findUnique").mockResolvedValueOnce({
      id: "admin-1",
      role: Role.ADMIN,
      isBlocked: false,
    } as never);

    await expect(
      updateUserRole("admin-1", "admin-1", Role.USER),
    ).rejects.toThrow("Không thể tự hạ quyền quản trị viên của chính mình.");
  });

  it("updateUserRole successfully updates role of target user", async () => {
    vi.spyOn(prisma.user, "findUnique")
      .mockResolvedValueOnce({
        id: "admin-1",
        role: Role.ADMIN,
        isBlocked: false,
      } as never)
      .mockResolvedValueOnce({
        id: "user-2",
        role: Role.USER,
      } as never);

    vi.spyOn(prisma.user, "update").mockResolvedValueOnce({
      id: "user-2",
      role: Role.ADMIN,
    } as never);

    const updated = await updateUserRole("admin-1", "user-2", Role.ADMIN);
    expect(updated.role).toBe(Role.ADMIN);
  });

  it("cleanupOrphanedImages scans R2 and deletes unreferenced files older than 2 hours", async () => {
    vi.spyOn(prisma.user, "findUnique").mockResolvedValueOnce({
      id: "admin-1",
      role: Role.ADMIN,
      isBlocked: false,
    } as never);

    const oldDate = new Date(Date.now() - 3 * 60 * 60 * 1000); // 3 hours old
    const recentDate = new Date(Date.now() - 10 * 60 * 1000); // 10 mins old

    vi.mocked(r2Storage.listR2Objects).mockResolvedValueOnce([
      { key: "questions/u1/in-use.webp", lastModified: oldDate, size: 50000 },
      {
        key: "questions/u1/orphan-old.webp",
        lastModified: oldDate,
        size: 60000,
      },
      {
        key: "questions/u1/orphan-recent.webp",
        lastModified: recentDate,
        size: 40000,
      },
    ]);

    vi.spyOn(prisma.question, "findMany").mockResolvedValueOnce([
      { imageUrl: "https://pub.dev/questions/u1/in-use.webp" },
    ] as never);

    vi.mocked(r2Storage.deleteImagesFromR2).mockResolvedValueOnce(1);

    const result = await cleanupOrphanedImages("admin-1");
    expect(result.scannedCount).toBe(3);
    expect(result.orphanedCount).toBe(1); // Only orphan-old.webp (> 2 hours)
    expect(result.deletedCount).toBe(1);
    expect(result.freedBytes).toBe(60000);
    expect(r2Storage.deleteImagesFromR2).toHaveBeenCalledWith([
      "questions/u1/orphan-old.webp",
    ]);
  });
});
