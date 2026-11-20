import { z } from "zod";
import { QuestionType } from "@prisma/client";

export const questionOptionSchema = z.object({
  id: z.string().trim().min(1, "Mã lựa chọn không được trống"),
  text: z.string().trim().min(1, "Nội dung lựa chọn không được trống"),
});

export const createQuestionSchema = z
  .object({
    text: z.string().trim().min(1, "Nội dung câu hỏi không được để trống"),
    type: z.enum(QuestionType).default(QuestionType.MULTIPLE_CHOICE),
    options: z
      .array(questionOptionSchema)
      .min(2, "Cần có ít nhất 2 lựa chọn đáp án")
      .max(26),
    correctAnswer: z.string().trim().min(1, "Vui lòng chọn đáp án đúng"),
    explanation: z.string().trim().optional().nullable(),
    orderIndex: z.number().int().nonnegative().optional(),
  })
  .refine(
    (data) => {
      return data.options.some((opt) => opt.id === data.correctAnswer);
    },
    {
      message: "Đáp án đúng phải trùng khớp với một trong các lựa chọn",
      path: ["correctAnswer"],
    },
  )
  .superRefine((data, ctx) => {
    const ids = data.options.map((option) => option.id);
    if (new Set(ids.map((id) => id.toLowerCase())).size !== ids.length) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: "Mã lựa chọn bị trùng.",
      });
    }
    if (
      data.type === QuestionType.TRUE_FALSE &&
      (ids.length !== 2 || !ids.includes("true") || !ids.includes("false"))
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: "Câu đúng/sai phải có hai lựa chọn true và false.",
      });
    }
  });

export const updateQuestionSchema = z
  .object({
    text: z
      .string()
      .trim()
      .min(1, "Nội dung câu hỏi không được để trống")
      .optional(),
    type: z.enum(QuestionType).optional(),
    options: z.array(questionOptionSchema).min(2).max(26).optional(),
    correctAnswer: z
      .string()
      .trim()
      .min(1, "Vui lòng chọn đáp án đúng")
      .optional(),
    explanation: z.string().trim().optional().nullable(),
    orderIndex: z.number().int().nonnegative().optional(),
  })
  .refine(
    (data) => {
      if (data.options && data.correctAnswer) {
        return data.options.some((opt) => opt.id === data.correctAnswer);
      }
      return true;
    },
    {
      message: "Đáp án đúng phải trùng khớp với một trong các lựa chọn",
      path: ["correctAnswer"],
    },
  );

export type QuestionOption = z.infer<typeof questionOptionSchema>;
export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;
export type UpdateQuestionInput = z.infer<typeof updateQuestionSchema>;
