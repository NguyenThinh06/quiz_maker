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
  showResultsMode: z.enum(["FULL", "SCORE_ONLY"]).default("FULL"),
  maxAttempts: z
    .number()
    .int()
    .min(0)
    .max(100)
    .default(0)
    .optional()
    .nullable(),
  accessCode: z.string().trim().max(30).optional().nullable(),
  showRanking: z.boolean().default(true),
  allowRetake: z.boolean().default(true),
  enableTabMonitoring: z.boolean().default(false).optional(),
  maxTabSwitches: z
    .number()
    .int()
    .min(0)
    .max(100)
    .default(0)
    .optional()
    .nullable(),
});

export type CreateExamInput = z.infer<typeof createExamSchema>;
export type CreateExamPayload = z.input<typeof createExamSchema>;

export const updateExamSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Tiêu đề bài kiểm tra không được để trống.")
    .max(120, "Tiêu đề bài kiểm tra tối đa 120 ký tự.")
    .optional(),
  description: z.string().trim().max(500).optional().nullable(),
  questionIds: z.array(z.string()).optional(),
  timeLimitMinutes: z
    .number()
    .int("Thời gian làm bài phải là số nguyên.")
    .min(0, "Thời gian làm bài không thể âm.")
    .max(300, "Thời gian làm bài tối đa 300 phút.")
    .optional(),
  shuffleQuestions: z.boolean().optional(),
  shuffleOptions: z.boolean().optional(),
  showResultsMode: z.enum(["FULL", "SCORE_ONLY"]).optional(),
  maxAttempts: z.number().int().min(0).max(100).optional().nullable(),
  accessCode: z.string().trim().max(30).optional().nullable(),
  showRanking: z.boolean().optional(),
  allowRetake: z.boolean().optional(),
  enableTabMonitoring: z.boolean().optional(),
  maxTabSwitches: z.number().int().min(0).max(100).optional().nullable(),
  isActive: z.boolean().optional(),
});

export type UpdateExamInput = z.infer<typeof updateExamSchema>;

export const tabSwitchLogItemSchema = z.object({
  at: z.string().datetime().or(z.string()),
  durationSeconds: z.number().nonnegative(),
  reason: z.string().optional(),
});

export const submitExamAttemptSchema = z.object({
  answers: z.array(
    z.object({
      questionId: z.string().min(1, "Thiếu mã câu hỏi."),
      selectedAnswer: z.string().min(1, "Thiếu câu trả lời được chọn."),
    }),
  ),
  startedAt: z.string().datetime().optional(),
  guestName: z.string().trim().max(60).optional(),
  accessCode: z.string().trim().max(50).optional(),
  tabSwitchCount: z.number().int().nonnegative().optional(),
  tabSwitchLogs: z.array(tabSwitchLogItemSchema).optional(),
});

export type SubmitExamAttemptInput = z.infer<typeof submitExamAttemptSchema>;

export const reviewAttemptSchema = z.object({
  reviewStatus: z.enum(["VALID", "INVALID", "PENALIZED"]),
  penaltyPoints: z.number().min(0).max(100).default(0).optional(),
  reviewNote: z.string().trim().max(1000).optional().nullable(),
});

export type ReviewAttemptInput = z.infer<typeof reviewAttemptSchema>;
