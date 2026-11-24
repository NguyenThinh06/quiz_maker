import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST, DELETE } from "./route";
import { auth } from "@/lib/auth/auth";
import {
  uploadAndCreateSource,
  deleteSources,
} from "@/services/source.service";

vi.mock("@/lib/auth/auth", () => ({ auth: vi.fn() }));
vi.mock("@/services/source.service", () => ({
  uploadAndCreateSource: vi.fn(),
  getSourcesByUser: vi.fn(),
  deleteSources: vi.fn(),
}));
const session = { user: { id: "owner", isBlocked: false } };
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(auth).mockResolvedValue(session as never);
});

function upload(name: string, content = "[]") {
  const body = new FormData();
  body.append(
    "file",
    new File([content], name, { type: "application/octet-stream" }),
  );
  return new Request("http://localhost/api/sources", { method: "POST", body });
}

describe("source API boundary", () => {
  it("returns a client error for a malformed multipart form", async () => {
    const response = await POST(
      new Request("http://localhost/api/sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      }),
    );
    expect(response.status).toBe(400);
    expect(uploadAndCreateSource).not.toHaveBeenCalled();
  });
  it("requires login and rejects blocked accounts", async () => {
    vi.mocked(auth).mockResolvedValueOnce(null as never);
    expect((await POST(upload("quiz.json"))).status).toBe(401);
    vi.mocked(auth).mockResolvedValueOnce({
      user: { ...session.user, isBlocked: true },
    } as never);
    expect((await POST(upload("quiz.json"))).status).toBe(403);
    expect(uploadAndCreateSource).not.toHaveBeenCalled();
  });
  it.each(["notes.md", "text.txt", "exam.docx", "archive.zip"])(
    "rejects unsupported format %s before invoking the service",
    async (name) => {
      expect((await POST(upload(name))).status).toBe(400);
      expect(uploadAndCreateSource).not.toHaveBeenCalled();
    },
  );
  it.each([
    ["scan.pdf", "application/pdf"],
    ["photo.png", "image/png"],
    ["photo.jpg", "image/jpeg"],
    ["photo.webp", "image/webp"],
  ])(
    "accepts OCR format %s and passes inferred MIME %s to source service",
    async (name, expectedMime) => {
      vi.mocked(uploadAndCreateSource).mockResolvedValue({
        id: "ocr-src",
      } as never);
      expect((await POST(upload(name, "binary-bytes"))).status).toBe(201);
      expect(uploadAndCreateSource).toHaveBeenCalledWith(
        "owner",
        expect.objectContaining({
          mimeType: expectedMime,
          buffer: Buffer.from("binary-bytes"),
        }),
      );
    },
  );
  it("accepts browser uploads with generic MIME and infers JSON from extension", async () => {
    vi.mocked(uploadAndCreateSource).mockResolvedValue({
      id: "source",
    } as never);
    expect((await POST(upload("QUIZ.JSON", "data"))).status).toBe(201);
    expect(uploadAndCreateSource).toHaveBeenCalledWith(
      "owner",
      expect.objectContaining({
        mimeType: "application/json",
        buffer: Buffer.from("data"),
      }),
    );
  });
  it("returns safe internal errors and validates bulk IDs", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(uploadAndCreateSource).mockRejectedValue(
      new Error("private connection string"),
    );
    const response = await POST(upload("quiz.json"));
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain("private");
    const invalid = await DELETE(
      new Request("http://localhost/api/sources", {
        method: "DELETE",
        body: JSON.stringify({ sourceIds: [23] }),
      }),
    );
    expect(invalid.status).toBe(400);
    expect(deleteSources).not.toHaveBeenCalled();
    log.mockRestore();
  });
});
