import { z } from "zod";

export const createExamSchema = z.object({
  libraryId: z.string().min(1, "Thiếu mã thư viện."),
  title: z
    .string()
    .trim()
    .min(1, "Tiêu đề bài kiểm tra không được để trống.")
    .max(120, "Tiêu đề bài kiểm tra tối đa 120 ký tự."),
  description: z.string().trim().max(500).optional(),
  questionCount: z
    .number()
    .int("Số lượng câu hỏi phải là số nguyên.")
    .positive("Số lượng câu hỏi phải lớn hơn 0.")
    .max(500, "Tối đa 500 câu hỏi."),
  questionIds: z.array(z.string()).optional(),
  timeLimitMinutes: z
    .number()
    .int("Thời gian làm bài phải là số nguyên.")
    .min(0, "Thời gian làm bài không thể âm.")
    .max(300, "Thời gian làm bài tối đa 300 phút (5 tiếng).")
    .default(15),
  shuffleQuestions: z.boolean().default(true),
  shuffleOptions: z.boolean().default(false),
});

export type CreateExamInput = z.infer<typeof createExamSchema>;

export const submitExamAttemptSchema = z.object({
  answers: z.array(
    z.object({
      questionId: z.string().min(1, "Thiếu mã câu hỏi."),
      selectedAnswer: z.string().min(1, "Thiếu câu trả lời được chọn."),
    }),
  ),
  startedAt: z.string().datetime().optional(),
  guestName: z.string().trim().max(60).optional(),
});

export type SubmitExamAttemptInput = z.infer<typeof submitExamAttemptSchema>;
