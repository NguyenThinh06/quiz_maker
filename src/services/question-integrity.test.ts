import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/db/prisma";
import { createQuestion, updateQuestion } from "./question.service";

const question = {
  id: "q",
  libraryId: "lib",
  text: "Question",
  type: "MULTIPLE_CHOICE" as const,
  options: [
    { id: "A", text: "Yes" },
    { id: "B", text: "No" },
  ],
  correctAnswer: "A",
  orderIndex: 0,
  explanation: null,
  library: { userId: "owner" },
};
beforeEach(() => vi.restoreAllMocks());
describe("persisted question integrity", () => {
  it("checks a partial answer change against existing options", async () => {
    vi.spyOn(prisma.question, "findUnique").mockResolvedValue(
      question as never,
    );
    const update = vi.spyOn(prisma.question, "update");
    await expect(
      updateQuestion("q", "owner", { correctAnswer: "missing" }),
    ).rejects.toThrow();
    await expect(
      updateQuestion("q", "owner", {
        options: [
          { id: "X", text: "X" },
          { id: "Y", text: "Y" },
        ],
      }),
    ).rejects.toThrow();
    expect(update).not.toHaveBeenCalled();
  });
  it("rejects duplicate IDs and invalid true/false option sets", async () => {
    vi.spyOn(prisma.library, "findUnique").mockResolvedValue({
      userId: "owner",
    } as never);
    const create = vi.spyOn(prisma.question, "create");
    await expect(
      createQuestion("lib", "owner", {
        ...question,
        options: [
          { id: "A", text: "One" },
          { id: "A", text: "Two" },
        ],
      }),
    ).rejects.toThrow();
    await expect(
      createQuestion("lib", "owner", { ...question, type: "TRUE_FALSE" }),
    ).rejects.toThrow();
    expect(create).not.toHaveBeenCalled();
  });
  it("preserves explicit index zero and appends after the current maximum", async () => {
    vi.spyOn(prisma.library, "findUnique").mockResolvedValue({
      userId: "owner",
    } as never);
    const create = vi
      .spyOn(prisma.question, "create")
      .mockResolvedValue(question as never);
    const aggregate = vi
      .spyOn(prisma.question, "aggregate")
      .mockResolvedValue({ _max: { orderIndex: 9 } } as never);
    await createQuestion("lib", "owner", question);
    expect(create.mock.calls[0][0].data.orderIndex).toBe(0);
    expect(aggregate).not.toHaveBeenCalled();
    await createQuestion("lib", "owner", {
      ...question,
      orderIndex: undefined,
    });
    expect(create.mock.calls[1][0].data.orderIndex).toBe(10);
  });
});
