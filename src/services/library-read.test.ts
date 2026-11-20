import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/db/prisma";
import {
  getLibraryForEditing,
  ForbiddenError,
  NotFoundError,
} from "./library.service";
import { getQuestionsByLibrary } from "./question.service";

beforeEach(() => vi.restoreAllMocks());
describe("library editor reads", () => {
  it("loads metadata and ordered questions in one Prisma operation", async () => {
    const find = vi.spyOn(prisma.library, "findUnique").mockResolvedValue({
      id: "lib",
      userId: "owner",
      questions: [{ id: "q" }],
    } as never);
    expect((await getLibraryForEditing("lib", "owner")).questions).toEqual([
      { id: "q" },
    ]);
    expect(find).toHaveBeenCalledTimes(1);
    expect(find.mock.calls[0][0]).toMatchObject({
      select: { questions: { orderBy: { orderIndex: "asc" } } },
    });
  });
  it("also avoids duplicate metadata lookups in the question-list API service", async () => {
    const find = vi.spyOn(prisma.library, "findUnique").mockResolvedValue({
      userId: "owner",
      questions: [{ id: "q" }],
    } as never);
    expect(await getQuestionsByLibrary("lib", "owner")).toEqual([{ id: "q" }]);
    expect(find).toHaveBeenCalledTimes(1);
  });
  it("never returns private questions to a different account", async () => {
    vi.spyOn(prisma.library, "findUnique").mockResolvedValue({
      userId: "other",
      questions: [{ id: "private" }],
    } as never);
    await expect(getLibraryForEditing("lib", "owner")).rejects.toBeInstanceOf(
      ForbiddenError,
    );
    await expect(getQuestionsByLibrary("lib", "owner")).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });
  it("preserves missing-library handling", async () => {
    vi.spyOn(prisma.library, "findUnique").mockResolvedValue(null);
    await expect(
      getLibraryForEditing("missing", "owner"),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
