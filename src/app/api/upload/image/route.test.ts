import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";
import { auth } from "@/lib/auth/auth";
import { uploadImageToR2 } from "@/lib/storage/r2";

vi.mock("@/lib/auth/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/storage/r2", () => ({
  uploadImageToR2: vi.fn(),
}));

describe("POST /api/upload/image", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns 401 when not authenticated", async () => {
    vi.mocked(auth).mockResolvedValueOnce(null as never);

    const formData = new FormData();
    const req = new Request("http://localhost:3000/api/upload/image", {
      method: "POST",
      body: formData,
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns 403 when user is blocked", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { id: "blocked-user", isBlocked: true },
    } as never);

    const formData = new FormData();
    const req = new Request("http://localhost:3000/api/upload/image", {
      method: "POST",
      body: formData,
    });

    const res = await POST(req);
    expect(res.status).toBe(403);
  });

  it("returns 400 when no file is uploaded", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { id: "user-1", isBlocked: false },
    } as never);

    const formData = new FormData();
    const req = new Request("http://localhost:3000/api/upload/image", {
      method: "POST",
      body: formData,
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toContain("chọn một tệp hình ảnh");
  });

  it("returns 400 when unsupported mime type is uploaded", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { id: "user-1", isBlocked: false },
    } as never);

    const formData = new FormData();
    const blob = new Blob(["test"], { type: "text/plain" });
    formData.append("file", blob, "test.txt");

    const req = new Request("http://localhost:3000/api/upload/image", {
      method: "POST",
      body: formData,
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toContain("không được hỗ trợ");
  });

  it("returns 201 with public URL when valid image is uploaded", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { id: "user-1", isBlocked: false },
    } as never);
    vi.mocked(uploadImageToR2).mockResolvedValueOnce(
      "https://pub-mock.r2.dev/questions/user-1/test.webp",
    );

    const formData = new FormData();
    const blob = new Blob(["fake-image-bytes"], { type: "image/webp" });
    formData.append("file", blob, "test.webp");

    const req = new Request("http://localhost:3000/api/upload/image", {
      method: "POST",
      body: formData,
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.data.url).toBe(
      "https://pub-mock.r2.dev/questions/user-1/test.webp",
    );
    expect(uploadImageToR2).toHaveBeenCalledTimes(1);
  });
});
