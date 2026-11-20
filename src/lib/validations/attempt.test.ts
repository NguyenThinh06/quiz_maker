import { describe, it, expect } from "vitest";
import { submitAttemptSchema } from "./attempt";

describe("submitAttemptSchema", () => {
  it("rejects duplicate answers and malformed start dates", () => {
    expect(
      submitAttemptSchema.safeParse({
        answers: [
          { questionId: "q", selectedAnswer: "A" },
          { questionId: "q", selectedAnswer: "B" },
        ],
      }).success,
    ).toBe(false);
    expect(
      submitAttemptSchema.safeParse({ answers: [], startedAt: "not-a-date" })
        .success,
    ).toBe(false);
  });
  it("validates valid submission array", () => {
    const input = {
      answers: [
        { questionId: "q1", selectedAnswer: "A" },
        { questionId: "q2", selectedAnswer: "true" },
      ],
    };
    const res = submitAttemptSchema.safeParse(input);
    expect(res.success).toBe(true);
  });

  it("fails when an answer has empty questionId or selectedAnswer", () => {
    const input = {
      answers: [{ questionId: "", selectedAnswer: "A" }],
    };
    const res = submitAttemptSchema.safeParse(input);
    expect(res.success).toBe(false);
  });
});
