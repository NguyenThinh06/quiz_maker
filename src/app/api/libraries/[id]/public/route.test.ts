import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";
import { auth } from "@/lib/auth/auth";
import { toggleLibraryPublic } from "@/services/library.service";
import { NextRequest } from "next/server";

vi.mock("@/lib/auth/auth", () => ({ auth: vi.fn() }));
vi.mock("@/services/library.service", () => ({
  toggleLibraryPublic: vi.fn(),
}));

describe("POST /api/libraries/[id]/public", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns 401 when not authenticated", async () => {
    vi.mocked(auth).mockResolvedValueOnce(null as never);

    const req = new NextRequest(
      "http://localhost:3000/api/libraries/lib-1/public",
      {
        method: "POST",
        body: JSON.stringify({ isPublic: true }),
      },
    );

    const res = await POST(req, { params: Promise.resolve({ id: "lib-1" }) });
    expect(res.status).toBe(401);
  });

  it("returns 403 when user is blocked", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { id: "user-1", isBlocked: true },
    } as never);

    const req = new NextRequest(
      "http://localhost:3000/api/libraries/lib-1/public",
      {
        method: "POST",
        body: JSON.stringify({ isPublic: true }),
      },
    );

    const res = await POST(req, { params: Promise.resolve({ id: "lib-1" }) });
    expect(res.status).toBe(403);
  });

  it("returns 400 when body lacks isPublic and shareMode", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { id: "user-1", isBlocked: false },
    } as never);

    const req = new NextRequest(
      "http://localhost:3000/api/libraries/lib-1/public",
      {
        method: "POST",
        body: JSON.stringify({ invalid: 123 }),
      },
    );

    const res = await POST(req, { params: Promise.resolve({ id: "lib-1" }) });
    expect(res.status).toBe(400);
  });

  it("updates sharing to CODE mode successfully", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { id: "user-1", isBlocked: false },
    } as never);

    vi.mocked(toggleLibraryPublic).mockResolvedValueOnce({
      id: "lib-1",
      name: "Đề thi",
      isPublic: false,
      shareCode: "k9x2m4pz",
      _count: { questions: 10 },
    } as never);

    const req = new NextRequest(
      "http://localhost:3000/api/libraries/lib-1/public",
      {
        method: "POST",
        body: JSON.stringify({ shareMode: "CODE" }),
      },
    );

    const res = await POST(req, { params: Promise.resolve({ id: "lib-1" }) });
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.data.shareCode).toBe("k9x2m4pz");
    expect(json.message).toContain("k9x2m4pz");
    expect(toggleLibraryPublic).toHaveBeenCalledWith(
      "lib-1",
      "user-1",
      false,
      "CODE",
    );
  });

  it("updates sharing to PUBLIC mode successfully", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { id: "user-1", isBlocked: false },
    } as never);

    vi.mocked(toggleLibraryPublic).mockResolvedValueOnce({
      id: "lib-1",
      name: "Đề thi",
      isPublic: true,
      shareCode: "pub12345",
      _count: { questions: 10 },
    } as never);

    const req = new NextRequest(
      "http://localhost:3000/api/libraries/lib-1/public",
      {
        method: "POST",
        body: JSON.stringify({ shareMode: "PUBLIC" }),
      },
    );

    const res = await POST(req, { params: Promise.resolve({ id: "lib-1" }) });
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.data.isPublic).toBe(true);
    expect(json.message).toContain("công khai");
    expect(toggleLibraryPublic).toHaveBeenCalledWith(
      "lib-1",
      "user-1",
      true,
      "PUBLIC",
    );
  });

  it("updates sharing to PRIVATE mode successfully", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { id: "user-1", isBlocked: false },
    } as never);

    vi.mocked(toggleLibraryPublic).mockResolvedValueOnce({
      id: "lib-1",
      name: "Đề thi",
      isPublic: false,
      shareCode: null,
      _count: { questions: 10 },
    } as never);

    const req = new NextRequest(
      "http://localhost:3000/api/libraries/lib-1/public",
      {
        method: "POST",
        body: JSON.stringify({ shareMode: "PRIVATE" }),
      },
    );

    const res = await POST(req, { params: Promise.resolve({ id: "lib-1" }) });
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.data.isPublic).toBe(false);
    expect(json.message).toContain("riêng tư");
    expect(toggleLibraryPublic).toHaveBeenCalledWith(
      "lib-1",
      "user-1",
      false,
      "PRIVATE",
    );
  });
});
