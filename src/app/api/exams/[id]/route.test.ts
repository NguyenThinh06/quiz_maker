import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, PATCH, DELETE } from "./route";
import { auth } from "@/lib/auth/auth";
import {
  getExamByIdForEditing,
  updateExam,
  deleteExam,
} from "@/services/exam.service";
import { NextRequest } from "next/server";

vi.mock("@/lib/auth/auth", () => ({ auth: vi.fn() }));
vi.mock("@/services/exam.service", () => ({
  getExamByIdForEditing: vi.fn(),
  updateExam: vi.fn(),
  deleteExam: vi.fn(),
}));

describe("/api/exams/[id]", () => {
  const context = { params: Promise.resolve({ id: "exam-123" }) };

  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe("GET /api/exams/[id]", () => {
    it("returns 401 when not logged in", async () => {
      vi.mocked(auth).mockResolvedValueOnce(null as never);
      const req = new NextRequest("http://localhost:3000/api/exams/exam-123");
      const res = await GET(req, context);
      expect(res.status).toBe(401);
    });

    it("returns 200 with exam data when authenticated", async () => {
      vi.mocked(auth).mockResolvedValueOnce({
        user: { id: "user-1", isBlocked: false },
      } as never);
      const mockExam = { id: "exam-123", title: "Test Exam" };
      vi.mocked(getExamByIdForEditing).mockResolvedValueOnce(mockExam as never);

      const req = new NextRequest("http://localhost:3000/api/exams/exam-123");
      const res = await GET(req, context);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.data).toEqual(mockExam);
    });
  });

  describe("PATCH /api/exams/[id]", () => {
    it("returns 401 when not logged in", async () => {
      vi.mocked(auth).mockResolvedValueOnce(null as never);
      const req = new NextRequest("http://localhost:3000/api/exams/exam-123", {
        method: "PATCH",
        body: JSON.stringify({ title: "Updated" }),
      });
      const res = await PATCH(req, context);
      expect(res.status).toBe(401);
    });

    it("returns 200 on valid update", async () => {
      vi.mocked(auth).mockResolvedValueOnce({
        user: { id: "user-1", isBlocked: false },
      } as never);
      const mockUpdated = { id: "exam-123", title: "Updated Title" };
      vi.mocked(updateExam).mockResolvedValueOnce(mockUpdated as never);

      const req = new NextRequest("http://localhost:3000/api/exams/exam-123", {
        method: "PATCH",
        body: JSON.stringify({
          title: "Updated Title",
          showResultsMode: "SCORE_ONLY",
          isActive: true,
        }),
      });
      const res = await PATCH(req, context);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.data).toEqual(mockUpdated);
    });
  });

  describe("DELETE /api/exams/[id]", () => {
    it("returns 401 when not logged in", async () => {
      vi.mocked(auth).mockResolvedValueOnce(null as never);
      const req = new NextRequest("http://localhost:3000/api/exams/exam-123", {
        method: "DELETE",
      });
      const res = await DELETE(req, context);
      expect(res.status).toBe(401);
    });

    it("returns 200 on successful deletion", async () => {
      vi.mocked(auth).mockResolvedValueOnce({
        user: { id: "user-1", isBlocked: false },
      } as never);
      vi.mocked(deleteExam).mockResolvedValueOnce(undefined as never);

      const req = new NextRequest("http://localhost:3000/api/exams/exam-123", {
        method: "DELETE",
      });
      const res = await DELETE(req, context);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.message).toContain("thành công");
    });
  });
});
