import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";
import { getPublicLibraries } from "@/services/library.service";
vi.mock("@/services/library.service", () => ({ getPublicLibraries: vi.fn() }));
beforeEach(() => vi.resetAllMocks());
describe("public pagination validation", () => {
  it.each(["limit=nope", "offset=NaN", "offset=-1", "limit=101", "limit=1.5"])(
    "rejects invalid query %s without calling Prisma",
    async (query) => {
      const response = await GET(
        new Request(`http://localhost/api/libraries/public?${query}`),
      );
      expect(response.status).toBe(400);
      expect(getPublicLibraries).not.toHaveBeenCalled();
    },
  );
  it("supplies bounded defaults for a valid query", async () => {
    vi.mocked(getPublicLibraries).mockResolvedValue({ items: [], total: 0 });
    expect(
      (await GET(new Request("http://localhost/api/libraries/public"))).status,
    ).toBe(200);
    expect(getPublicLibraries).toHaveBeenCalledWith({ limit: 50, offset: 0 });
  });
});
