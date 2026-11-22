import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";
import { auth } from "@/lib/auth/auth";
import { cleanupOrphanedImages } from "@/services/admin.service";

vi.mock("@/lib/auth/auth", () => ({ auth: vi.fn() }));
vi.mock("@/services/admin.service", () => ({
  cleanupOrphanedImages: vi.fn(),
}));

describe("POST /api/admin/cleanup-images", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns 401 when not logged in", async () => {
    vi.mocked(auth).mockResolvedValueOnce(null as never);
    const res = await POST();
    expect(res.status).toBe(401);
  });

  it("returns 403 when user is blocked", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { id: "blocked-admin", isBlocked: true },
    } as never);
    const res = await POST();
    expect(res.status).toBe(403);
  });

  it("calls cleanupOrphanedImages and returns 200 on success", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { id: "admin-1", isBlocked: false },
    } as never);

    vi.mocked(cleanupOrphanedImages).mockResolvedValueOnce({
      scannedCount: 10,
      orphanedCount: 3,
      deletedCount: 3,
      freedBytes: 153600,
    });

    const res = await POST();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.deletedCount).toBe(3);
    expect(cleanupOrphanedImages).toHaveBeenCalledWith("admin-1");
  });
});
