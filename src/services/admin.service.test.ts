import { describe, it, expect, vi } from "vitest";
import {
  ensureAdmin,
  setUserBlockStatus,
  updateUserRole,
} from "./admin.service";
import { prisma, Role } from "@/lib/db/prisma";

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
});
