import { beforeEach, describe, it, expect, vi } from "vitest";
import { prisma } from "@/lib/db/prisma";
import {
  createLibraryFromMultipleSources,
  createLibraryFromSource,
  importSourcesIntoLibrary,
  updateSourceText,
} from "./import.service";
import { ForbiddenError } from "./library.service";

const rawText = JSON.stringify([
  { text: "Question?", options: ["Yes", "No"], correctAnswer: "B" },
]);
const source = {
  id: "s1",
  userId: "owner",
  status: "COMPLETED",
  fileName: "quiz.json",
  rawText,
};
beforeEach(() => vi.restoreAllMocks());

function transactionMock() {
  const tx = {
    library: { create: vi.fn().mockResolvedValue({ id: "library-new" }) },
    question: {
      createMany: vi.fn(),
      aggregate: vi.fn().mockResolvedValue({ _max: { orderIndex: 8 } }),
    },
    source: { updateMany: vi.fn() },
  };
  vi.spyOn(prisma, "$transaction").mockImplementation(
    async (callback: unknown) =>
      (callback as (client: typeof tx) => Promise<unknown>)(tx) as never,
  );
  return tx;
}

describe("library import transactions", () => {
  it("batch-creates validated questions, keeps visibility and deduplicates source IDs", async () => {
    vi.spyOn(prisma.source, "findMany").mockResolvedValue([source] as never);
    const tx = transactionMock();
    await createLibraryFromMultipleSources(
      ["s1", "s1"],
      "owner",
      "New",
      "Topic",
      true,
    );
    expect(tx.library.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ isPublic: true, userId: "owner" }),
      }),
    );
    expect(tx.question.createMany.mock.calls[0][0].data).toHaveLength(1);
    expect(tx.question.createMany.mock.calls[0][0].data[0]).toMatchObject({
      correctAnswer: "B",
      orderIndex: 0,
    });
    expect(tx.source.updateMany.mock.calls[0][0].where.userId).toBe("owner");
  });

  it("refuses foreign/missing sources before creating a library", async () => {
    vi.spyOn(prisma.source, "findMany").mockResolvedValue([]);
    const transaction = vi.spyOn(prisma, "$transaction");
    await expect(
      createLibraryFromMultipleSources(["foreign"], "owner", "Name"),
    ).rejects.toBeInstanceOf(ForbiddenError);
    expect(transaction).not.toHaveBeenCalled();
  });

  it.each([null, "not questions", "[]"])(
    "never inserts fabricated questions for invalid content %s",
    async (text) => {
      vi.spyOn(prisma.source, "findMany").mockResolvedValue([
        { ...source, rawText: text },
      ] as never);
      const transaction = vi.spyOn(prisma, "$transaction");
      await expect(
        createLibraryFromMultipleSources(["s1"], "owner", "Name"),
      ).rejects.toThrow();
      expect(transaction).not.toHaveBeenCalled();
    },
  );

  it("rejects empty custom text instead of silently importing the old content", async () => {
    vi.spyOn(prisma.source, "findUnique").mockResolvedValue(source as never);
    await expect(
      createLibraryFromSource("s1", "owner", "Name", undefined, ""),
    ).rejects.toThrow();
  });

  it("validates saved content and checks source ownership", async () => {
    vi.spyOn(prisma.source, "findUnique").mockResolvedValue(source as never);
    const update = vi
      .spyOn(prisma.source, "update")
      .mockResolvedValue(source as never);
    await expect(
      updateSourceText("s1", "other", rawText),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(updateSourceText("s1", "owner", "[]")).rejects.toThrow();
    expect(update).not.toHaveBeenCalled();
    await updateSourceText("s1", "owner", rawText);
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "s1", userId: "owner" } }),
    );
  });

  it("appends after the maximum existing order index rather than question count", async () => {
    vi.spyOn(prisma.library, "findUnique").mockResolvedValue({
      id: "lib",
      userId: "owner",
    } as never);
    vi.spyOn(prisma.source, "findMany").mockResolvedValue([source] as never);
    const tx = transactionMock();
    expect(await importSourcesIntoLibrary("lib", ["s1"], "owner")).toEqual({
      libraryId: "lib",
      addedQuestionsCount: 1,
    });
    expect(tx.question.createMany.mock.calls[0][0].data[0].orderIndex).toBe(9);
  });
});
