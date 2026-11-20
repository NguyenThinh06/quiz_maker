import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/db/prisma";
import {
  uploadAndCreateSource,
  getSourcesByUser,
  getSourceById,
  deleteSource,
  deleteSources,
} from "./source.service";
import { ForbiddenError, NotFoundError } from "./library.service";

const body = Buffer.from(
  JSON.stringify([{ text: "Q?", options: ["A1", "B1"], correctAnswer: "B" }]),
);
const input = {
  fileName: "quiz.json",
  fileSize: body.length,
  mimeType: "application/json" as const,
  buffer: body,
};

beforeEach(() => vi.restoreAllMocks());

describe("inline source persistence without external storage", () => {
  it("validates content and stores normalized questions in PostgreSQL", async () => {
    const create = vi
      .spyOn(prisma.source, "create")
      .mockResolvedValue({ id: "s1" } as never);
    await uploadAndCreateSource("owner", input);
    const args = create.mock.calls[0][0];
    expect(args.data.fileKey).toBe("");
    expect(args.data.status).toBe("COMPLETED");
    expect(JSON.parse(String(args.data.rawText))[0].correctAnswer).toBe("B");
    expect(args.omit).toEqual({ fileKey: true });
  });

  it("rejects malformed content and inconsistent size before writing", async () => {
    const create = vi.spyOn(prisma.source, "create");
    await expect(
      uploadAndCreateSource("owner", { ...input, fileSize: body.length + 1 }),
    ).rejects.toThrow();
    await expect(
      uploadAndCreateSource("owner", {
        ...input,
        buffer: Buffer.from("x"),
        fileSize: 1,
      }),
    ).rejects.toThrow();
    expect(create).not.toHaveBeenCalled();
  });

  it("checks library ownership before accepting imported content", async () => {
    vi.spyOn(prisma.library, "findUnique").mockResolvedValue({
      userId: "other",
    } as never);
    const create = vi.spyOn(prisma.source, "create");
    await expect(
      uploadAndCreateSource("owner", { ...input, libraryId: "private" }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    expect(create).not.toHaveBeenCalled();
  });

  it("omits large content and obsolete storage keys from list responses", async () => {
    const find = vi.spyOn(prisma.source, "findMany").mockResolvedValue([]);
    await getSourcesByUser("owner");
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "owner" },
        omit: { fileKey: true, rawText: true },
      }),
    );
  });

  it("rejects access and deletion by another owner", async () => {
    vi.spyOn(prisma.source, "findUnique").mockResolvedValue({
      id: "s1",
      userId: "other",
    } as never);
    const remove = vi.spyOn(prisma.source, "delete");
    await expect(getSourceById("s1", "owner")).rejects.toBeInstanceOf(
      ForbiddenError,
    );
    await expect(deleteSource("s1", "owner")).rejects.toBeInstanceOf(
      ForbiddenError,
    );
    expect(remove).not.toHaveBeenCalled();
  });

  it("reports missing sources", async () => {
    vi.spyOn(prisma.source, "findUnique").mockResolvedValue(null);
    await expect(getSourceById("missing", "owner")).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it("deletes sources with an owner filter, without touching legacy storage", async () => {
    vi.spyOn(prisma.source, "findUnique").mockResolvedValue({
      id: "s1",
      userId: "owner",
      status: "PENDING",
    } as never);
    const remove = vi
      .spyOn(prisma.source, "delete")
      .mockResolvedValue({ id: "s1" } as never);
    const bulk = vi
      .spyOn(prisma.source, "deleteMany")
      .mockResolvedValue({ count: 1 });
    await deleteSource("s1", "owner");
    expect(remove).toHaveBeenCalled();
    expect(await deleteSources(["s1", "other-owned"], "owner")).toEqual({
      count: 1,
    });
    expect(bulk).toHaveBeenCalledWith({
      where: { id: { in: ["s1", "other-owned"] }, userId: "owner" },
    });
  });
});
