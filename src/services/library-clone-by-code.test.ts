import { describe, it, expect, vi, beforeEach } from "vitest";
import { importLibraryByCode } from "./library.service";
import { prisma } from "@/lib/db/prisma";
import { NotFoundError, ForbiddenError, BadRequestError } from "@/lib/errors";

describe("importLibraryByCode", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("throws BadRequestError if code is empty", async () => {
    await expect(importLibraryByCode("", "user-1")).rejects.toThrow(
      BadRequestError,
    );
    await expect(importLibraryByCode("   ", "user-1")).rejects.toThrow(
      BadRequestError,
    );
  });

  it("imports library by Exam shareCode successfully", async () => {
    const mockExam = {
      id: "exam-1",
      libraryId: "lib-1",
      creatorId: "teacher-1",
      title: "Đề thi Toán HK1",
      description: "Mô tả đề thi",
      questionCount: 2,
      questionIds: ["q-1", "q-2"],
      shareCode: "k8x2m9pq",
      isActive: true,
      library: {
        id: "lib-1",
        name: "Toán 12 Cơ bản",
        topic: "Đại số",
        questions: [
          {
            id: "q-1",
            text: "Câu 1?",
            imageUrl: "https://r2.dev/pic1.webp",
            type: "MULTIPLE_CHOICE",
            options: [{ id: "opt-1", text: "A" }],
            correctAnswer: "opt-1",
            explanation: "Giải thích 1",
            orderIndex: 0,
          },
          {
            id: "q-2",
            text: "Câu 2?",
            type: "TRUE_FALSE",
            options: [{ id: "opt-2", text: "Đúng" }],
            correctAnswer: "opt-2",
            explanation: "Giải thích 2",
            orderIndex: 1,
          },
        ],
      },
    };

    vi.spyOn(prisma.exam, "findFirst").mockResolvedValueOnce(mockExam as never);

    const mockCreatedLibrary = {
      id: "new-lib-1",
      name: "Đề thi Toán HK1 (Nhập từ mã k8x2m9pq)",
      topic: "Đại số",
      userId: "user-target",
    };

    const createManyMock = vi.fn().mockResolvedValue({ count: 2 });
    vi.spyOn(prisma, "$transaction").mockImplementation(async (cb: unknown) => {
      const tx = {
        library: {
          create: vi.fn().mockResolvedValue(mockCreatedLibrary),
        },
        question: {
          createMany: createManyMock,
        },
      };
      return (cb as (client: typeof tx) => Promise<unknown>)(tx) as never;
    });

    const result = await importLibraryByCode("k8x2m9pq", "user-target");

    expect(result).toEqual(mockCreatedLibrary);
    expect(createManyMock).toHaveBeenCalledWith({
      data: expect.arrayContaining([
        expect.objectContaining({
          imageUrl: "https://r2.dev/pic1.webp",
        }),
      ]),
    });
    expect(prisma.exam.findFirst).toHaveBeenCalledWith({
      where: {
        OR: [
          { shareCode: { equals: "k8x2m9pq", mode: "insensitive" } },
          { id: "k8x2m9pq" },
        ],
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
  });

  it("extracts shareCode from full exam URL and strips '#' or '@'", async () => {
    vi.spyOn(prisma.exam, "findFirst").mockResolvedValueOnce({
      id: "exam-1",
      title: "Đề thi Văn",
      shareCode: "van12345",
      questionIds: null,
      isActive: true,
      library: {
        name: "Văn 12",
        topic: "Văn học",
        questions: [
          {
            id: "q-1",
            text: "Câu 1",
            type: "MULTIPLE_CHOICE",
            options: [],
            correctAnswer: "a",
            explanation: null,
            orderIndex: 0,
          },
        ],
      },
    } as never);

    vi.spyOn(prisma, "$transaction").mockImplementation(async (cb: unknown) => {
      const tx = {
        library: {
          create: vi.fn().mockResolvedValue({ id: "lib-van" }),
        },
        question: {
          createMany: vi.fn().mockResolvedValue({ count: 1 }),
        },
      };
      return (cb as (client: typeof tx) => Promise<unknown>)(tx) as never;
    });

    const result = await importLibraryByCode(
      "https://quizmaker.app/exam/van12345",
      "user-target",
    );
    expect(result).toEqual({ id: "lib-van" });
  });

  it("imports public library directly by Library ID", async () => {
    vi.spyOn(prisma.exam, "findFirst").mockResolvedValueOnce(null);

    const mockPublicLib = {
      id: "lib-public-123",
      name: "Lịch sử Thế giới",
      topic: "Sử",
      description: "Đề thi lịch sử",
      isPublic: true,
      shareCode: null,
      userId: "teacher-other",
      questions: [
        {
          id: "q-hist-1",
          text: "Chiến tranh TG 2 kết thúc năm nào?",
          type: "MULTIPLE_CHOICE",
          options: [{ id: "opt-1945", text: "1945" }],
          correctAnswer: "opt-1945",
          explanation: null,
          orderIndex: 0,
        },
      ],
    };

    vi.spyOn(prisma.library, "findFirst").mockResolvedValue(
      mockPublicLib as never,
    );
    vi.spyOn(prisma.library, "findUnique").mockResolvedValue(
      mockPublicLib as never,
    );

    vi.spyOn(prisma, "$transaction").mockImplementation(async (cb: unknown) => {
      const tx = {
        library: {
          create: vi
            .fn()
            .mockResolvedValue({ id: "cloned-lib", name: "Bản sao" }),
        },
        question: {
          createMany: vi.fn().mockResolvedValue({ count: 1 }),
        },
      };
      return (cb as (client: typeof tx) => Promise<unknown>)(tx) as never;
    });

    const result = await importLibraryByCode("lib-public-123", "user-target");
    expect(result).toEqual({ id: "cloned-lib", name: "Bản sao" });
  });

  it("imports private library successfully if matching shareCode is provided", async () => {
    vi.spyOn(prisma.exam, "findFirst").mockResolvedValueOnce(null);

    const mockSharedLib = {
      id: "lib-priv-with-code",
      name: "Đề thi Sinh học Nâng cao",
      topic: "Sinh học",
      description: "Chỉ chia sẻ qua mã bí mật",
      isPublic: false,
      shareCode: "bio999code",
      userId: "teacher-other",
      questions: [
        {
          id: "q-bio-1",
          text: "Đơn vị cấu tạo nên protein là gì?",
          type: "MULTIPLE_CHOICE",
          options: [{ id: "opt-aa", text: "Axit amin" }],
          correctAnswer: "opt-aa",
          explanation: null,
          orderIndex: 0,
        },
      ],
    };

    vi.spyOn(prisma.library, "findFirst").mockResolvedValue(
      mockSharedLib as never,
    );
    vi.spyOn(prisma.library, "findUnique").mockResolvedValue(
      mockSharedLib as never,
    );

    vi.spyOn(prisma, "$transaction").mockImplementation(async (cb: unknown) => {
      const tx = {
        library: {
          create: vi.fn().mockResolvedValue({
            id: "cloned-bio-lib",
            name: "Đề thi Sinh học Nâng cao (Nhập từ mã bio999code)",
          }),
        },
        question: {
          createMany: vi.fn().mockResolvedValue({ count: 1 }),
        },
      };
      return (cb as (client: typeof tx) => Promise<unknown>)(tx) as never;
    });

    const result = await importLibraryByCode("bio999code", "user-target");
    expect(result).toEqual({
      id: "cloned-bio-lib",
      name: "Đề thi Sinh học Nâng cao (Nhập từ mã bio999code)",
    });
  });

  it("throws ForbiddenError if target library by ID is private, has no shareCode, and not owned by user", async () => {
    vi.spyOn(prisma.exam, "findFirst").mockResolvedValueOnce(null);

    vi.spyOn(prisma.library, "findFirst").mockResolvedValueOnce({
      id: "lib-private-123",
      isPublic: false,
      shareCode: null,
      userId: "other-user",
      questions: [],
    } as never);

    await expect(
      importLibraryByCode("lib-private-123", "user-target"),
    ).rejects.toThrow(ForbiddenError);
  });

  it("throws NotFoundError if code does not match any Exam or Library", async () => {
    vi.spyOn(prisma.exam, "findFirst").mockResolvedValueOnce(null);
    vi.spyOn(prisma.library, "findFirst").mockResolvedValueOnce(null);

    await expect(
      importLibraryByCode("nonexistent-code-999", "user-target"),
    ).rejects.toThrow(NotFoundError);
  });
});
