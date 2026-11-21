import { describe, it, expect, vi, beforeEach } from "vitest";
import { toggleLibraryPublic } from "./library.service";
import { prisma } from "@/lib/db/prisma";

describe("toggleLibraryPublic & sharing options", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("sets mode CODE: isPublic becomes false and a unique shareCode is assigned", async () => {
    const mockLibrary = {
      id: "lib-test-1",
      userId: "user-1",
      name: "Kho đề Hóa học",
      isPublic: false,
      shareCode: null,
    };

    vi.spyOn(prisma.library, "findUnique")
      .mockResolvedValueOnce(mockLibrary as never) // in getLibraryById
      .mockResolvedValueOnce(null); // in generateLibraryShareCode collision check

    vi.spyOn(prisma.library, "update").mockResolvedValueOnce({
      ...mockLibrary,
      isPublic: false,
      shareCode: "mockCode1",
      _count: { questions: 5 },
    } as never);

    const result = await toggleLibraryPublic(
      "lib-test-1",
      "user-1",
      false,
      "CODE",
    );

    expect(result.isPublic).toBe(false);
    expect(result.shareCode).toBe("mockCode1");
    expect(prisma.library.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "lib-test-1" },
        data: expect.objectContaining({
          isPublic: false,
          shareCode: expect.any(String),
        }),
      }),
    );
  });

  it("sets mode PUBLIC: isPublic becomes true and retains or generates shareCode", async () => {
    const mockLibrary = {
      id: "lib-test-2",
      userId: "user-1",
      name: "Kho đề Địa lý",
      isPublic: false,
      shareCode: "existing123",
    };

    vi.spyOn(prisma.library, "findUnique").mockResolvedValueOnce(
      mockLibrary as never,
    );

    vi.spyOn(prisma.library, "update").mockResolvedValueOnce({
      ...mockLibrary,
      isPublic: true,
      shareCode: "existing123",
      _count: { questions: 10 },
    } as never);

    const result = await toggleLibraryPublic(
      "lib-test-2",
      "user-1",
      true,
      "PUBLIC",
    );

    expect(result.isPublic).toBe(true);
    expect(result.shareCode).toBe("existing123");
    expect(prisma.library.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "lib-test-2" },
        data: {
          isPublic: true,
          shareCode: "existing123",
        },
      }),
    );
  });

  it("sets mode PRIVATE: isPublic becomes false and shareCode is revoked (null)", async () => {
    const mockLibrary = {
      id: "lib-test-3",
      userId: "user-1",
      name: "Kho đề Giáo dục công dân",
      isPublic: true,
      shareCode: "someCode99",
    };

    vi.spyOn(prisma.library, "findUnique").mockResolvedValueOnce(
      mockLibrary as never,
    );

    vi.spyOn(prisma.library, "update").mockResolvedValueOnce({
      ...mockLibrary,
      isPublic: false,
      shareCode: null,
      _count: { questions: 8 },
    } as never);

    const result = await toggleLibraryPublic(
      "lib-test-3",
      "user-1",
      false,
      "PRIVATE",
    );

    expect(result.isPublic).toBe(false);
    expect(result.shareCode).toBeNull();
    expect(prisma.library.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "lib-test-3" },
        data: {
          isPublic: false,
          shareCode: null,
        },
      }),
    );
  });
});
