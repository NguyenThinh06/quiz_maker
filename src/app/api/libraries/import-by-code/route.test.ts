import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";
import { auth } from "@/lib/auth/auth";
import { importLibraryByCode } from "@/services/library.service";
import { NextRequest } from "next/server";

vi.mock("@/lib/auth/auth", () => ({ auth: vi.fn() }));
vi.mock("@/services/library.service", () => ({
  importLibraryByCode: vi.fn(),
}));

describe("POST /api/libraries/import-by-code", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns 401 when not authenticated", async () => {
    vi.mocked(auth).mockResolvedValueOnce(null as never);

    const req = new NextRequest(
      "http://localhost:3000/api/libraries/import-by-code",
      {
        method: "POST",
        body: JSON.stringify({ code: "abc12345" }),
      },
    );

    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns 403 when user is blocked", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { id: "user-1", isBlocked: true },
    } as never);

    const req = new NextRequest(
      "http://localhost:3000/api/libraries/import-by-code",
      {
        method: "POST",
        body: JSON.stringify({ code: "abc12345" }),
      },
    );

    const res = await POST(req);
    expect(res.status).toBe(403);
  });

  it("returns 400 when code is empty or missing", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { id: "user-1", isBlocked: false },
    } as never);

    const req = new NextRequest(
      "http://localhost:3000/api/libraries/import-by-code",
      {
        method: "POST",
        body: JSON.stringify({ code: "   " }),
      },
    );

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 201 and cloned library on success", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { id: "user-1", isBlocked: false },
    } as never);

    const mockCloned = { id: "cloned-1", name: "Đề thi mới" };
    vi.mocked(importLibraryByCode).mockResolvedValueOnce(mockCloned as never);

    const req = new NextRequest(
      "http://localhost:3000/api/libraries/import-by-code",
      {
        method: "POST",
        body: JSON.stringify({ code: "abc12345", customName: "Tên tùy chỉnh" }),
      },
    );

    const res = await POST(req);
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.data).toEqual(mockCloned);
    expect(importLibraryByCode).toHaveBeenCalledWith(
      "abc12345",
      "user-1",
      "Tên tùy chỉnh",
    );
  });
});
