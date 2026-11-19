import { describe, it, expect } from "vitest";
import {
  createLibrarySchema,
  updateLibrarySchema,
  libraryQuerySchema,
} from "./library";

describe("Library Validation Schemas", () => {
  describe("createLibrarySchema", () => {
    it("validates valid input", () => {
      const result = createLibrarySchema.safeParse({
        name: "Kiểm tra 1 tiết",
        topic: "Vật lý",
        description: "Chương 1 Động học",
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.name).toBe("Kiểm tra 1 tiết");
        expect(result.data.topic).toBe("Vật lý");
      }
    });

    it("fails when name is empty", () => {
      const result = createLibrarySchema.safeParse({
        name: "",
      });
      expect(result.success).toBe(false);
    });

    it("trims whitespace from name", () => {
      const result = createLibrarySchema.safeParse({
        name: "   Toán 12   ",
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.name).toBe("Toán 12");
      }
    });
  });

  describe("updateLibrarySchema", () => {
    it("allows partial updates", () => {
      const result = updateLibrarySchema.safeParse({
        topic: "Hóa học hữu cơ",
      });
      expect(result.success).toBe(true);
    });

    it("rejects empty name if provided", () => {
      const result = updateLibrarySchema.safeParse({
        name: "   ",
      });
      expect(result.success).toBe(false);
    });
  });

  describe("libraryQuerySchema", () => {
    it("provides default sortBy and sortOrder", () => {
      const result = libraryQuerySchema.safeParse({});
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.sortBy).toBe("updatedAt");
        expect(result.data.sortOrder).toBe("desc");
      }
    });

    it("parses valid search query", () => {
      const result = libraryQuerySchema.safeParse({
        search: "Toán",
        sortBy: "name",
        sortOrder: "asc",
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.search).toBe("Toán");
        expect(result.data.sortBy).toBe("name");
        expect(result.data.sortOrder).toBe("asc");
      }
    });
  });
});
