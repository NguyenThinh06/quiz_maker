import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "./route";
import { auth } from "@/lib/auth/auth";
import { createExam, getExamsByUser } from "@/services/exam.service";
import { NextRequest } from "next/server";

vi.mock("@/lib/auth/auth", () => ({ auth: vi.fn() }));
vi.mock("@/services/exam.service", () => ({
  createExam: vi.fn(),
  getExamsByUser: vi.fn(),
}));

describe("/api/exams", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe("GET /api/exams", () => {
    it("returns 401 when not logged in", async () => {
      vi.mocked(auth).mockResolvedValueOnce(null as never);
      const res = await GET();
      expect(res.status).toBe(401);
    });

    it("returns 200 and list of exams for user", async () => {
      vi.mocked(auth).mockResolvedValueOnce({
        user: { id: "user-1" },
      } as never);
      const mockExams = [{ id: "exam-1", title: "Đề 1" }];
      vi.mocked(getExamsByUser).mockResolvedValueOnce(mockExams as never);

      const res = await GET();
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.exams).toEqual(mockExams);
      expect(getExamsByUser).toHaveBeenCalledWith("user-1");
    });
  });

  describe("POST /api/exams", () => {
    it("returns 401 when not logged in", async () => {
      vi.mocked(auth).mockResolvedValueOnce(null as never);
      const req = new NextRequest("http://localhost:3000/api/exams", {
        method: "POST",
        body: JSON.stringify({}),
      });
      const res = await POST(req);
      expect(res.status).toBe(401);
    });

    it("returns 400 when body fails validation", async () => {
      vi.mocked(auth).mockResolvedValueOnce({
        user: { id: "user-1", isBlocked: false },
      } as never);
      const req = new NextRequest("http://localhost:3000/api/exams", {
        method: "POST",
        body: JSON.stringify({ libraryId: "" }),
      });
      const res = await POST(req);
      expect(res.status).toBe(400);
    });

    it("returns 201 on success", async () => {
      vi.mocked(auth).mockResolvedValueOnce({
        user: { id: "user-1", isBlocked: false },
      } as never);
      const mockCreated = { id: "exam-1", title: "Đề 1" };
      vi.mocked(createExam).mockResolvedValueOnce(mockCreated as never);

      const req = new NextRequest("http://localhost:3000/api/exams", {
        method: "POST",
        body: JSON.stringify({
          libraryId: "lib-1",
          title: "Đề thi Toán",
          questionCount: 10,
          timeLimitMinutes: 15,
        }),
      });
      const res = await POST(req);
      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.exam).toEqual(mockCreated);
    });
  });
});
