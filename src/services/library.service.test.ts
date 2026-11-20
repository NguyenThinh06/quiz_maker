import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/db/prisma";
import {
  createLibrary,
  getLibraries,
  getLibraryById,
  updateLibrary,
  deleteLibrary,
  toggleLibraryPublic,
  getPublicLibraries,
  cloneLibrary,
  NotFoundError,
  ForbiddenError,
} from "./library.service";

describe("Library Service (CRUD & Ownership)", () => {
  let userAId: string;
  let userBId: string;
  let testLibId: string;

  beforeAll(async () => {
    if (process.env.CI) return;

    try {
      const userA = await prisma.user.create({
        data: {
          email: `user-a-${Date.now()}@test.com`,
          name: "Teacher A",
        },
      });
      userAId = userA.id;

      const userB = await prisma.user.create({
        data: {
          email: `user-b-${Date.now()}@test.com`,
          name: "Teacher B",
        },
      });
      userBId = userB.id;
    } catch (err) {
      console.warn("Database not available for library service tests", err);
    }
  });

  afterAll(async () => {
    if (process.env.CI) return;
    try {
      if (userAId) {
        await prisma.user.delete({ where: { id: userAId } }).catch(() => {});
      }
      if (userBId) {
        await prisma.user.delete({ where: { id: userBId } }).catch(() => {});
      }
      await prisma.$disconnect();
    } catch {}
  });

  it("creates a library for user A", async () => {
    if (process.env.CI || !userAId) return;

    const lib = await createLibrary(userAId, {
      name: "Đề thi Sử 12",
      topic: "Lịch sử Việt Nam",
      description: "Giai đoạn 1945-1975",
    });

    expect(lib.id).toBeDefined();
    expect(lib.userId).toBe(userAId);
    expect(lib.name).toBe("Đề thi Sử 12");
    expect(lib._count.questions).toBe(0);

    testLibId = lib.id;
  });

  it("lists libraries for user A only", async () => {
    if (process.env.CI || !userAId) return;

    const listA = await getLibraries(userAId);
    expect(listA.length).toBeGreaterThanOrEqual(1);
    expect(listA.some((l) => l.id === testLibId)).toBe(true);

    const listB = await getLibraries(userBId);
    expect(listB.some((l) => l.id === testLibId)).toBe(false);
  });

  it("retrieves library by ID for owner", async () => {
    if (process.env.CI || !userAId || !testLibId) return;

    const lib = await getLibraryById(testLibId, userAId);
    expect(lib.id).toBe(testLibId);
    expect(lib.name).toBe("Đề thi Sử 12");
  });

  it("forbids non-owner from accessing user A library", async () => {
    if (process.env.CI || !userBId || !testLibId) return;

    await expect(getLibraryById(testLibId, userBId)).rejects.toThrow(
      ForbiddenError,
    );
  });

  it("throws NotFoundError for non-existent library ID", async () => {
    if (process.env.CI || !userAId) return;

    await expect(getLibraryById("non-existent-id", userAId)).rejects.toThrow(
      NotFoundError,
    );
  });

  it("updates library for owner and forbids non-owner", async () => {
    if (process.env.CI || !userAId || !userBId || !testLibId) return;

    await expect(
      updateLibrary(testLibId, userBId, { name: "Hacked Name" }),
    ).rejects.toThrow(ForbiddenError);

    const updated = await updateLibrary(testLibId, userAId, {
      name: "Đề thi Sử 12 nâng cao",
    });
    expect(updated.name).toBe("Đề thi Sử 12 nâng cao");
  });

  it("toggles public status and allows public reading", async () => {
    if (process.env.CI || !userAId || !userBId || !testLibId) return;

    // Toggle to public
    const publicLib = await toggleLibraryPublic(testLibId, userAId, true);
    expect(publicLib.isPublic).toBe(true);

    const publicList = await getPublicLibraries({ search: "Sử" });
    expect(publicList.items.some((item) => item.id === testLibId)).toBe(true);

    // Any user can read when allowPublic is true
    const readByB = await getLibraryById(testLibId, userBId, true);
    expect(readByB.id).toBe(testLibId);

    // Toggle back to private
    const privateLib = await toggleLibraryPublic(testLibId, userAId, false);
    expect(privateLib.isPublic).toBe(false);
  });

  it("clones a public library to another user account", async () => {
    if (process.env.CI || !userAId || !userBId || !testLibId) return;

    // Make public first
    await toggleLibraryPublic(testLibId, userAId, true);

    // User B clones the library
    const cloned = await cloneLibrary(
      testLibId,
      userBId,
      "Bản sao Sử của User B",
    );
    expect(cloned.userId).toBe(userBId);
    expect(cloned.name).toBe("Bản sao Sử của User B");
    expect(cloned.isPublic).toBe(false);

    // Clean up cloned
    await deleteLibrary(cloned.id, userBId);
  });

  it("deletes library for owner and forbids non-owner", async () => {
    if (process.env.CI || !userAId || !userBId || !testLibId) return;

    await expect(deleteLibrary(testLibId, userBId)).rejects.toThrow(
      ForbiddenError,
    );

    const deleted = await deleteLibrary(testLibId, userAId);
    expect(deleted.id).toBe(testLibId);

    await expect(getLibraryById(testLibId, userAId)).rejects.toThrow(
      NotFoundError,
    );
  });
});
