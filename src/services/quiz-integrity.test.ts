import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/db/prisma";
import { submitQuiz } from "./quiz.service";
import { getAttemptDetails } from "./results.service";

beforeEach(() => vi.restoreAllMocks());
describe("quiz submission and result boundaries", () => {
  it.each([
    [{ questionId: "foreign", selectedAnswer: "A" }],
    [{ questionId: "q", selectedAnswer: "missing" }],
    [
      { questionId: "q", selectedAnswer: "A" },
      { questionId: "q", selectedAnswer: "B" },
    ],
  ])(
    "rejects unknown, invalid and duplicate answers before starting a transaction",
    async (...submissions) => {
      vi.spyOn(prisma.library, "findUnique").mockResolvedValue({
        isPublic: true,
        questions: [
          { id: "q", correctAnswer: "A", options: [{ id: "A" }, { id: "B" }] },
        ],
      } as never);
      const transaction = vi.spyOn(prisma, "$transaction");
      await expect(submitQuiz("lib", "owner", submissions)).rejects.toThrow();
      expect(transaction).not.toHaveBeenCalled();
    },
  );
  it.each([new Date("invalid"), new Date("2999-01-01")])(
    "rejects invalid/future start dates",
    async (date) => {
      vi.spyOn(prisma.library, "findUnique").mockResolvedValue({
        isPublic: true,
        questions: [{ id: "q" }],
      } as never);
      await expect(submitQuiz("lib", "owner", [], date)).rejects.toThrow(
        /Thời gian/,
      );
    },
  );
  it("returns an intentional validation failure for an empty quiz", async () => {
    vi.spyOn(prisma.library, "findUnique").mockResolvedValue({
      isPublic: true,
      questions: [],
    } as never);
    await expect(submitQuiz("lib", "owner", [])).rejects.toMatchObject({
      status: 400,
    });
  });
  it("revokes public guest-result access when a library becomes private", async () => {
    vi.spyOn(prisma.attempt, "findUnique").mockResolvedValue({
      userId: null,
      library: { isPublic: false, userId: "owner" },
    } as never);
    await expect(getAttemptDetails("attempt", undefined)).rejects.toMatchObject(
      { status: 403 },
    );
    await expect(getAttemptDetails("attempt", "other")).rejects.toMatchObject({
      status: 403,
    });
  });
});
