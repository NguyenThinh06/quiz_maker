import { describe, it, expect, vi, beforeEach } from "vitest";
import { verifyTurnstileToken } from "./turnstile";

describe("verifyTurnstileToken", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("returns error if token is empty", async () => {
    const result = await verifyTurnstileToken("");
    expect(result.success).toBe(false);
    expect(result.error).toContain("xác thực bảo vệ");
  });

  it("returns error if secret key is missing in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("CLOUDFLARE_TURNSTILE_SECRET_KEY", "");

    const result = await verifyTurnstileToken("dummy-token");
    expect(result.success).toBe(false);
    expect(result.error).toContain("chưa được cấu hình");
  });

  it("succeeds when Cloudflare responds with success: true", async () => {
    vi.stubEnv("CLOUDFLARE_TURNSTILE_SECRET_KEY", "custom-secret");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      json: async () => ({ success: true }),
    } as Response);

    const result = await verifyTurnstileToken("valid-token", "1.2.3.4");
    expect(result.success).toBe(true);
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      expect.objectContaining({
        method: "POST",
      }),
    );
  });

  it("fails when Cloudflare responds with success: false", async () => {
    vi.stubEnv("CLOUDFLARE_TURNSTILE_SECRET_KEY", "custom-secret");
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      json: async () => ({
        success: false,
        "error-codes": ["invalid-input-response"],
      }),
    } as Response);

    const result = await verifyTurnstileToken("invalid-token");
    expect(result.success).toBe(false);
    expect(result.error).toContain("không thành công");
  });

  it("handles network failure gracefully", async () => {
    vi.stubEnv("CLOUDFLARE_TURNSTILE_SECRET_KEY", "custom-secret");
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(
      new Error("Network connection lost"),
    );

    const result = await verifyTurnstileToken("any-token");
    expect(result.success).toBe(false);
    expect(result.error).toContain("Lỗi kết nối");
  });
});
