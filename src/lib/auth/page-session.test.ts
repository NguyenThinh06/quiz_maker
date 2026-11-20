import { beforeEach, describe, expect, it, vi } from "vitest";
import { auth } from "./auth";
import { getPageSession } from "./page-session";

vi.mock("./auth", () => ({ auth: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (destination: string) => {
    throw new Error(`redirect:${destination}`);
  },
}));
beforeEach(() => vi.resetAllMocks());

describe("server page authorization without Proxy", () => {
  it("reads a live session and blocks private pages for anonymous requests", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    await expect(getPageSession("/import/private")).rejects.toThrow(
      "redirect:/login?callbackUrl=%2Fimport%2Fprivate",
    );
  });
  it("uses current account permissions rather than cached JWT claims", async () => {
    vi.mocked(auth).mockResolvedValue({
      user: { id: "u", role: "USER", isBlocked: false },
    } as never);
    await expect(getPageSession("/admin")).rejects.toThrow(
      "redirect:/dashboard",
    );
    vi.mocked(auth).mockResolvedValue({
      user: { id: "u", role: "ADMIN", isBlocked: false },
    } as never);
    expect((await getPageSession("/admin"))?.user.role).toBe("ADMIN");
  });
  it("keeps blocked accounts off pages while leaving login/sign-out accessible", async () => {
    vi.mocked(auth).mockResolvedValue({
      user: { id: "u", role: "USER", isBlocked: true },
    } as never);
    await expect(getPageSession("/dashboard")).rejects.toThrow(
      "redirect:/login?error=AccountBlocked",
    );
    expect((await getPageSession("/login"))?.user.isBlocked).toBe(true);
  });
  it("keeps public pages available to guests", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    expect(await getPageSession("/explore")).toBeNull();
    expect(await getPageSession("/quiz/take/public")).toBeNull();
  });
});
