import { describe, it, expect } from "vitest";
import { safeCallbackPath } from "./redirect";

describe("safe sign-in redirects", () => {
  it.each([
    undefined,
    "https://example.test",
    "//example.test",
    "/\\example.test",
    "/\nexample.test",
  ])("rejects external or malformed callback %s", (value) => {
    expect(safeCallbackPath(value)).toBe("/dashboard");
  });
  it("preserves local paths and their query strings", () => {
    expect(safeCallbackPath("/library/abc?tab=questions")).toBe(
      "/library/abc?tab=questions",
    );
  });
});
