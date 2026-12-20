import { describe, it, expect } from "vitest";
import { createQuestionSchema, updateQuestionSchema } from "./question";
import { QuestionType } from "@prisma/client";

describe("Question Validation Schemas", () => {
  describe("createQuestionSchema", () => {
    it("validates a standard multiple choice question", () => {
      const result = createQuestionSchema.safeParse({
        text: "Thủ đô của Việt Nam là gì?",
        type: QuestionType.MULTIPLE_CHOICE,
        options: [
          { id: "A", text: "Hà Nội" },
          { id: "B", text: "TP. Hồ Chí Minh" },
          { id: "C", text: "Đà Nẵng" },
          { id: "D", text: "Cần Thơ" },
        ],
        correctAnswer: "A",
        explanation: "Hà Nội là thủ đô của nước CHXHCN Việt Nam.",
      });

      expect(result.success).toBe(true);
    });

    it("validates a true/false question", () => {
      const result = createQuestionSchema.safeParse({
        text: "Mặt trời mọc ở hướng Đông.",
        type: QuestionType.TRUE_FALSE,
        options: [
          { id: "true", text: "Đúng" },
          { id: "false", text: "Sai" },
        ],
        correctAnswer: "true",
      });

      expect(result.success).toBe(true);
    });

    it("fails when correctAnswer does not match any option ID", () => {
      const result = createQuestionSchema.safeParse({
        text: "Câu hỏi test",
        type: QuestionType.MULTIPLE_CHOICE,
        options: [
          { id: "A", text: "Lựa chọn 1" },
          { id: "B", text: "Lựa chọn 2" },
        ],
        correctAnswer: "C", // Invalid, not in options
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain(
          "Đáp án đúng phải trùng khớp",
        );
      }
    });

    it("fails when there are fewer than 2 options", () => {
      const result = createQuestionSchema.safeParse({
        text: "Câu hỏi test",
        options: [{ id: "A", text: "Chỉ 1 lựa chọn" }],
        correctAnswer: "A",
      });

      expect(result.success).toBe(false);
    });

    it("fails when question text is empty", () => {
      const result = createQuestionSchema.safeParse({
        text: "   ",
        options: [
          { id: "A", text: "Opt 1" },
          { id: "B", text: "Opt 2" },
        ],
        correctAnswer: "A",
      });

      expect(result.success).toBe(false);
    });

    it("validates a short answer question without requiring options", () => {
      const result = createQuestionSchema.safeParse({
        text: "Tìm nghiệm của phương trình 2x = 10",
        type: QuestionType.SHORT_ANSWER,
        options: [],
        correctAnswer: "5",
        points: 0.5,
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.points).toBe(0.5);
      }
    });

    it("validates a THPT QG 4-subitems true/false question", () => {
      const result = createQuestionSchema.safeParse({
        text: "Cho hàm số f(x). Xét tính đúng sai:",
        type: QuestionType.TRUE_FALSE,
        options: [
          { id: "a", text: "Mệnh đề 1" },
          { id: "b", text: "Mệnh đề 2" },
          { id: "c", text: "Mệnh đề 3" },
          { id: "d", text: "Mệnh đề 4" },
        ],
        correctAnswer: "a:true,b:false,c:true,d:true",
        points: 1.0,
      });

      expect(result.success).toBe(true);
    });

    it("validates question with valid imageUrl or empty imageUrl", () => {
      const validWithImage = createQuestionSchema.safeParse({
        text: "Cho hình vẽ sau:",
        imageUrl: "https://pub-abc123.r2.dev/questions/triangle.webp",
        type: QuestionType.MULTIPLE_CHOICE,
        options: [
          { id: "A", text: "30 độ" },
          { id: "B", text: "60 độ" },
        ],
        correctAnswer: "A",
      });
      expect(validWithImage.success).toBe(true);

      const validWithEmpty = createQuestionSchema.safeParse({
        text: "Không có hình",
        imageUrl: "",
        type: QuestionType.MULTIPLE_CHOICE,
        options: [
          { id: "A", text: "1" },
          { id: "B", text: "2" },
        ],
        correctAnswer: "A",
      });
      expect(validWithEmpty.success).toBe(true);

      const invalidImage = createQuestionSchema.safeParse({
        text: "Hình lỗi",
        imageUrl: "not-a-valid-url",
        type: QuestionType.MULTIPLE_CHOICE,
        options: [
          { id: "A", text: "1" },
          { id: "B", text: "2" },
        ],
        correctAnswer: "A",
      });
      expect(invalidImage.success).toBe(false);
    });
  });

  describe("updateQuestionSchema", () => {
    it("allows updating only text", () => {
      const result = updateQuestionSchema.safeParse({
        text: "Nội dung câu hỏi cập nhật mới",
      });

      expect(result.success).toBe(true);
    });

    it("allows updating TRUE_FALSE questions with sub-items and image", () => {
      const result = updateQuestionSchema.safeParse({
        type: QuestionType.TRUE_FALSE,
        options: [
          { id: "a", text: "Ý 1" },
          { id: "b", text: "Ý 2" },
          { id: "c", text: "Ý 3" },
          { id: "d", text: "Ý 4" },
        ],
        correctAnswer: "a:true,b:false,c:true,d:false",
        imageUrl: "https://pub-abc.r2.dev/questions/diagram.webp",
      });

      expect(result.success).toBe(true);
    });

    it("allows updating TRUE_FALSE questions with pipe-separated answers", () => {
      const result = updateQuestionSchema.safeParse({
        type: QuestionType.TRUE_FALSE,
        options: [
          { id: "a", text: "Ý A" },
          { id: "b", text: "Ý B" },
        ],
        correctAnswer: "a:true|b:false",
        imageUrl:
          "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      });

      expect(result.success).toBe(true);
    });

    it("fails if both options and correctAnswer are provided but do not match in MULTIPLE_CHOICE", () => {
      const result = updateQuestionSchema.safeParse({
        type: QuestionType.MULTIPLE_CHOICE,
        options: [
          { id: "A", text: "Opt 1" },
          { id: "B", text: "Opt 2" },
        ],
        correctAnswer: "Z",
      });

      expect(result.success).toBe(false);
    });

    it("allows updating only imageUrl with valid URL, data URL, relative path, or null", () => {
      expect(
        updateQuestionSchema.safeParse({
          imageUrl: "https://example.com/test.png",
        }).success,
      ).toBe(true);

      expect(
        updateQuestionSchema.safeParse({
          imageUrl: "/uploads/image.png",
        }).success,
      ).toBe(true);

      expect(
        updateQuestionSchema.safeParse({
          imageUrl: "data:image/webp;base64,123",
        }).success,
      ).toBe(true);

      expect(
        updateQuestionSchema.safeParse({
          imageUrl: null,
        }).success,
      ).toBe(true);

      expect(
        updateQuestionSchema.safeParse({
          imageUrl: "",
        }).success,
      ).toBe(true);

      expect(
        updateQuestionSchema.safeParse({
          imageUrl: "invalid url with spaces and symbols @@#$",
        }).success,
      ).toBe(false);
    });

    it("validates question points strictly within range 0.05 to 10.0", () => {
      expect(
        createQuestionSchema.safeParse({
          text: "Câu hỏi 1",
          type: QuestionType.MULTIPLE_CHOICE,
          options: [
            { id: "A", text: "1" },
            { id: "B", text: "2" },
          ],
          correctAnswer: "A",
          points: 0.04,
        }).success,
      ).toBe(false);

      expect(
        createQuestionSchema.safeParse({
          text: "Câu hỏi 1",
          type: QuestionType.MULTIPLE_CHOICE,
          options: [
            { id: "A", text: "1" },
            { id: "B", text: "2" },
          ],
          correctAnswer: "A",
          points: 10.5,
        }).success,
      ).toBe(false);

      expect(
        createQuestionSchema.safeParse({
          text: "Câu hỏi 1",
          type: QuestionType.MULTIPLE_CHOICE,
          options: [
            { id: "A", text: "1" },
            { id: "B", text: "2" },
          ],
          correctAnswer: "A",
          points: 0.25,
        }).success,
      ).toBe(true);

      expect(
        createQuestionSchema.safeParse({
          text: "Câu hỏi 1",
          type: QuestionType.MULTIPLE_CHOICE,
          options: [
            { id: "A", text: "1" },
            { id: "B", text: "2" },
          ],
          correctAnswer: "A",
          points: 10.0,
        }).success,
      ).toBe(true);

      expect(updateQuestionSchema.safeParse({ points: 0 }).success).toBe(false);
      expect(updateQuestionSchema.safeParse({ points: 15 }).success).toBe(
        false,
      );
      expect(updateQuestionSchema.safeParse({ points: 2.5 }).success).toBe(
        true,
      );
    });

    it("validates FILL_IN_BLANK questions and rejects missing placeholders or answers", () => {
      expect(
        createQuestionSchema.safeParse({
          text: "GTNN là {{1}} tại $x =$ {{2}}.",
          type: QuestionType.FILL_IN_BLANK,
          options: [],
          correctAnswer: '{"1":"-1","2":"2|2,0"}',
          points: 1.0,
        }).success,
      ).toBe(true);

      expect(
        createQuestionSchema.safeParse({
          text: "Không có placeholder.",
          type: QuestionType.FILL_IN_BLANK,
          options: [],
          correctAnswer: '{"1":"-1"}',
        }).success,
      ).toBe(false);

      expect(
        createQuestionSchema.safeParse({
          text: "Ô {{1}} và ô {{2}}.",
          type: QuestionType.FILL_IN_BLANK,
          options: [],
          correctAnswer: '{"1":"-1"}',
        }).success,
      ).toBe(false);
    });

    it("validates DRAG_AND_DROP questions and enforces option bank constraints", () => {
      expect(
        createQuestionSchema.safeParse({
          text: "Chọn {{1}} và {{2}}.",
          type: QuestionType.DRAG_AND_DROP,
          options: [
            { id: "1", text: "Hai" },
            { id: "2", text: "Ba" },
            { id: "3", text: "Bốn (nhiễu)" },
          ],
          correctAnswer: '{"1":"1","2":"2"}',
          points: 1.0,
        }).success,
      ).toBe(true);

      // Fewer options than blanks
      expect(
        createQuestionSchema.safeParse({
          text: "Chọn {{1}} và {{2}}.",
          type: QuestionType.DRAG_AND_DROP,
          options: [{ id: "1", text: "Hai" }],
          correctAnswer: '{"1":"1","2":"1"}',
        }).success,
      ).toBe(false);

      // Same option assigned to two blanks
      expect(
        createQuestionSchema.safeParse({
          text: "Chọn {{1}} và {{2}}.",
          type: QuestionType.DRAG_AND_DROP,
          options: [
            { id: "1", text: "Hai" },
            { id: "2", text: "Ba" },
          ],
          correctAnswer: '{"1":"1","2":"1"}',
        }).success,
      ).toBe(false);

      // Unknown option ID
      expect(
        createQuestionSchema.safeParse({
          text: "Chọn {{1}}.",
          type: QuestionType.DRAG_AND_DROP,
          options: [{ id: "1", text: "Hai" }],
          correctAnswer: '{"1":"99"}',
        }).success,
      ).toBe(false);
    });
  });
});
