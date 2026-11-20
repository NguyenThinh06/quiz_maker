import { describe, it, expect, vi } from "vitest";
import { z } from "zod";
import { apiErrorResponse } from "./api-error";
import { BadRequestError, ForbiddenError, NotFoundError } from "@/lib/errors";

describe("safe API failures", () => {
  it("preserves intentional application status codes", async () => {
    for (const [error, status] of [
      [new BadRequestError("invalid"), 400],
      [new ForbiddenError("denied"), 403],
      [new NotFoundError("missing"), 404],
    ] as const) {
      expect(apiErrorResponse(error).status).toBe(status);
    }
  });
  it("returns 400 for malformed JSON and schema errors", () => {
    expect(
      apiErrorResponse(new SyntaxError("private parser text")).status,
    ).toBe(400);
    const result = z.string().safeParse(42);
    if (!result.success)
      expect(apiErrorResponse(result.error).status).toBe(400);
  });
  it("never exposes unknown errors from database/internal services", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = apiErrorResponse(
      new Error("postgresql://secret-user:password@internal-host"),
    );
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain("password");
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});
